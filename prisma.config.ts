import path from "node:path";
import { defineConfig } from "prisma/config";

export default defineConfig({
    schema: path.join(__dirname, "prisma", "schema.prisma"),
    // Required by db push / migrate
    datasource: {
        url: "file:./dev.db",
    },
});
