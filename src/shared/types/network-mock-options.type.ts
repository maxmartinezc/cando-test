export type NetworkMockOptions = {
  method: "GET" | "POST" | "PUT" | "DELETE";
  status: number;
  body?: object;
  headers?: Record<string, string>;
  delay?: number;
};
