"use client";

import { useQuery } from "@tanstack/react-query";
import { DeliveryAddressApi } from "../api/deliveryAddressApi";

export const deliveryAddressKeys = {
  all: ["delivery-address"] as const,
  list: () => [...deliveryAddressKeys.all, "list"] as const,
};

export const useDeliveryAddresses = () =>
  useQuery({
    queryKey: deliveryAddressKeys.list(),
    queryFn: DeliveryAddressApi.list,
    retry: false,
  });
