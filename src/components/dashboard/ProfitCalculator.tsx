"use client";

import { useState } from "react";
import { formatNgn } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  Calculator,
  TrendingUp,
  Weight,
  Package,
  Ship,
  CreditCard,
  Megaphone,
  ArrowRight,
  Loader2,
} from "lucide-react";

interface CalculatorInput {
  supplierPrice: string;
  supplierCurrency: string;
  quantity: string;
  weightKg: string;
  shippingMethod: "air" | "sea";
}

interface CalculationResult {
  productCost: number;
  shippingCost: number;
  clearingCost: number;
  localDelivery: number;
  packagingCost: number;
  paystackFee: number;
  adReserve: number;
  totalLandedCost: number;
  costPerUnit: number;
  suggestedPrice: number;
  profitPerUnit: number;
  marginPercent: number;
  roiPercent: number;
}

export function ProfitCalculator() {
  const [input, setInput] = useState<CalculatorInput>({
    supplierPrice: "",
    supplierCurrency: "CNY",
    quantity: "50",
    weightKg: "",
    shippingMethod: "air",
  });
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function calculate() {
    if (!input.supplierPrice || !input.quantity || !input.weightKg) return;

    setLoading(true);
    setError(null);

    try {
      const