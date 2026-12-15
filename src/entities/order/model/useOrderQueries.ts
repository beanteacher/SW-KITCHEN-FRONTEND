"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { OrderApi } from "../api/orderApi";

export const orderKeys = {
  all: ["order"] as const,
  myList: (page: number) => [...orderKeys.all, "my-list", page] as const,
  detail: (id: number) => [...orderKeys.all, "detail", id] as const,
};

export const useMyOrders = (page: number) =>
  useQuery({
    queryKey: orderKeys.myList(page),
    queryFn: () => OrderApi.myList({ page, size: 20 }),
    placeholderData: keepPreviousData,
    retry: false,
  });

export const useMyOrder = (id: number) =>
  useQuery({ queryKey: orderKeys.detail(id), queryFn: () => OrderApi.detail(id), retry: false });
