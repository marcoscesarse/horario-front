import {z} from "zod";

export const createSemesterSchema = z.object({
    name : z.string().min(4,"O nome do semestre deve ter no mínimo 4 caracteres")
});

export type CreateSemesterInput = z.infer<typeof createSemesterSchema>;