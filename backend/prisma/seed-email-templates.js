import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import prismaClientPackage from "@prisma/client";
import { emailTemplates, fluidTemplateHtml } from "../src/lib/email-templates.js";

const { PrismaClient } = prismaClientPackage;

const adapter = new PrismaMariaDb({
  host: process.env.DATABASE_HOST,
  port: Number(process.env.DATABASE_PORT),
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  connectionLimit: 10,
  connectTimeout: 30000,
  ssl: { rejectUnauthorized: false },
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const tenants = await prisma.tenant.findMany({
    select: { tenant_id: true, tenant_name: true },
  });
  console.log(`Found ${tenants.length} tenant(s)`);

  for (const tenant of tenants) {
    const legacy = await prisma.email_template.findMany({
      where: { tenant_fk: tenant.tenant_id, body_html: { contains: "max-width:600px" } },
      select: { email_template_id: true, body_html: true },
    });
    for (const template of legacy) {
      const bodyHtml = fluidTemplateHtml(template.body_html);
      if (bodyHtml !== template.body_html) {
        await prisma.email_template.update({
          where: { email_template_id: template.email_template_id },
          data: { body_html: bodyHtml },
        });
      }
    }
    if (legacy.length) console.log(`Made ${legacy.length} template(s) full width for ${tenant.tenant_name}`);

    const existing = await prisma.email_template.count({
      where: { tenant_fk: tenant.tenant_id },
    });
    if (existing > 0) {
      console.log(`Skipping ${tenant.tenant_name} (already has ${existing} template(s))`);
      continue;
    }

    await prisma.email_template.createMany({
      data: emailTemplates.map((t) => {
        const { html, text, ...rest } = t;
        return {
          ...rest,
          body_html: html,
          body_text: text,
          tenant_fk: tenant.tenant_id,
        };
      }),
    });
    console.log(`Seeded ${emailTemplates.length} templates for ${tenant.tenant_name}`);
  }

  await prisma.$disconnect();
  console.log("Done.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
