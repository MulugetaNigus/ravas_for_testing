import type { Express, RequestHandler } from "express";
import session from "express-session";
import connectPg from "connect-pg-simple";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import { sendMerchantCredentialsSMS } from "./services/twilio";

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: sessionTtl,
    },
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
}

export async function createUser(data: {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  merchantId?: number | null;
  role: string;
}) {
  const hashedPassword = await bcrypt.hash(data.password, 10);
  const [user] = await db.insert(users).values({
    email: data.email,
    password: hashedPassword,
    firstName: data.firstName,
    lastName: data.lastName,
    phone: data.phone,
    merchantId: data.merchantId,
    role: data.role,
    status: "active",
  }).returning();
  return user;
}

export async function getUserByEmail(email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user;
}

export async function getUserById(id: string) {
  const [user] = await db.select().from(users).where(eq(users.id, id));
  return user;
}

export async function getUsers() {
  return await db.select().from(users);
}

export const isAuthenticated: RequestHandler = (req, res, next) => {
  if ((req.session as any).userId) {
    return next();
  }
  return res.status(401).json({ message: "Unauthorized" });
};

export function registerAuthRoutes(app: Express): void {
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password required" });
      }

      const user = await getUserByEmail(email.toLowerCase());
      
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      if (user.status !== "active") {
        return res.status(403).json({ message: "Account is disabled" });
      }

      (req.session as any).userId = user.id;
      (req.session as any).userRole = user.role;

      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ success: true });
    });
  });

  app.get("/api/auth/user", async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      if (!userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await getUserById(userId);
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.get("/api/users", isAuthenticated, async (req, res) => {
    try {
      const userRole = (req.session as any).userRole;
      if (userRole !== "gov_admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const allUsers = await getUsers();
      const safeUsers = allUsers.map(({ password: _, ...u }) => u);
      res.json(safeUsers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/users", isAuthenticated, async (req, res) => {
    try {
      const userRole = (req.session as any).userRole;
      if (userRole !== "gov_admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const { email, password, firstName, lastName, phone, merchantId, role } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password required" });
      }

      const existingUser = await getUserByEmail(email.toLowerCase());
      if (existingUser) {
        return res.status(400).json({ message: "Email already exists" });
      }

      const user = await createUser({
        email: email.toLowerCase(),
        password,
        firstName,
        lastName,
        phone,
        merchantId: merchantId || null,
        role: role || "merchant_cashier",
      });

      // Send SMS with login credentials if phone is provided
      if (phone) {
        const protocol = req.protocol;
        const host = req.get("host");
        const loginUrl = `${protocol}://${host}`;
        
        try {
          await sendMerchantCredentialsSMS(phone, email.toLowerCase(), password, loginUrl);
          console.log(`Credentials SMS sent to ${phone} for ${email}`);
        } catch (smsError) {
          console.error("Failed to send credentials SMS:", smsError);
          // Don't fail the request if SMS fails
        }
      }

      const { password: _, ...safeUser } = user;
      res.status(201).json(safeUser);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });
}

export async function seedGovAdmin() {
  const existingGov = await getUserByEmail("gov@ravas.com.et");
  if (!existingGov) {
    console.log("Seeding government admin user...");
    await createUser({
      email: "gov@ravas.com.et",
      password: "112233",
      firstName: "Government",
      lastName: "Admin",
      role: "gov_admin",
    });
    console.log("Government admin created: gov@ravas.com.et / 112233");
  }
  
  // Seed platform owner
  const existingPlatformOwner = await getUserByEmail("platform@ravas.com.et");
  if (!existingPlatformOwner) {
    console.log("Seeding platform owner user...");
    await createUser({
      email: "platform@ravas.com.et",
      password: "112233",
      firstName: "Platform",
      lastName: "Owner",
      role: "platform_owner",
    });
    console.log("Platform owner created: platform@ravas.com.et / 112233");
  }
}
