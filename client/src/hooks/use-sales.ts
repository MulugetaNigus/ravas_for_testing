import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

// Sales hooks
export function useSales() {
  return useQuery({
    queryKey: [api.sales.list.path],
    queryFn: async () => {
      const res = await fetch(api.sales.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch sales");
      return api.sales.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateSale() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: z.infer<typeof api.sales.create.input>) => {
      const res = await fetch(api.sales.create.path, {
        method: api.sales.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to process sale");
      }
      return api.sales.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.sales.list.path] });
      // Don't show generic toast here, handle in UI for receipt showing
    },
    onError: (error: Error) => {
      toast({
        title: "Transaction Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

// Receipt Verification Hook
export function useVerifyReceipt(receiptNo: string) {
  return useQuery({
    queryKey: [api.receipts.verify.path, receiptNo],
    queryFn: async () => {
      if (!receiptNo) return null;
      const url = buildUrl(api.receipts.verify.path, { receiptNo });
      const res = await fetch(url); // Public endpoint, no credentials needed usually
      if (!res.ok) throw new Error("Failed to verify receipt");
      return api.receipts.verify.responses[200].parse(await res.json());
    },
    enabled: !!receiptNo && receiptNo.length > 5,
    retry: false,
  });
}
