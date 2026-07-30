import { z } from "zod";

export const chatSessionIdSchema = z.string().min(1);
