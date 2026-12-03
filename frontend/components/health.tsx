"use client";

import { useIsMutating, useQuery } from "@tanstack/react-query";
import { fetchSystem, SystemQueryError } from "@/lib/api";
import { listModels } from "@/lib/classifier-api";

export const modelsKey = ["instrument-models"];
export const trainingKey = ["instrument-training"];

export function useModels() {
  return useQuery({ queryKey: modelsKey, queryFn: ({ signal }) => listModels(signal), retry: false, refetchInterval: 10000 });
}

export function ModelIndicator() {
  const models = useModels();
  const training = useIsMutating({ mutationKey: trainingKey }) > 0;
  const trained = models.isSuccess && models.data.length > 0;
  const label = training ? "Training model" : models.isPending ? "Checking model"
    : models.isError ? "Model status unavailable" : trained ? "Model trained" : "Model not trained";
  return <span className="health" role="status">
    <span className={trained && !training ? "dot connected" : "dot"} aria-hidden="true" />{label}
  </span>;
}

export function useSystem() {
  return useQuery({
    queryKey: ["system"],
    queryFn: ({ signal }) => fetchSystem(signal),
    retry: false,
    staleTime: 5000,
    refetchInterval: 10000,
  });
}

export function HealthIndicator() {
  const query = useSystem();
  const code = query.error instanceof SystemQueryError ? query.error.code : undefined;
  const label = query.isPending ? "Checking backend"
    : !query.isError ? "Backend connected"
    : code === "BACKEND_UNAVAILABLE" ? "Backend offline"
    : code === "corrupt_metadata" || code === "storage_unavailable" ? "Backend connected, storage error"
    : "Backend status unavailable";
  const state = query.isPending ? "loading" : query.isError ? "offline" : "connected";
  return <span className="health" role="status"><span className={`dot ${state}`} aria-hidden="true" />{label}</span>;
}
