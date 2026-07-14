import mongoose from "mongoose";
import ShippingCompany from "@/models/ShippingCompany";
import connectDB from "@/lib/db";

const shippingCompanies = [
  {
    name: "ChinaDojo",
    slug: "chinadojo",
    contact: {
      whatsapp: "+86 195 8746 4415",
      phone: "+86 195 8746 4415",
      website: "https://chinadojo.org",
    },
    warehouseAddress: {
      chinese: "广州市白云区石井街道石坛西路万鼎外贸城1号仓库",
      english:
        "No.1 Warehouse, Wanding Foreign Trade City, Shitan West Road, Shijing Street, Baiyun District, Guangzhou",
      city: "Guangzhou",
    },
    rates: {
      air: {
        pricePerKg: 9.2, // USD per kg (from their TikTok)
        deliveryDays: 10,
        notes: "Normal goods. Battery/liquid: $9.9/kg, 15 days.",
      },
    },
    services: {
      procurement: true,
      consolidation: true,
      inspection: true,
      customsClearing: true,
    },
    notes:
      "Procurement + shipping. Pays suppliers in RMB. Accepts Naira. Best for beginners.",
    rating: 5,
    isActive: true,
  },
  {
    name: "SkyJet Logistics",
    slug: "skyjet",
    contact: {
      whatsapp: "08164400471",
      phone: "08188588965",
      website: "https://www.skyjet.ltd",
    },
    warehouseAddress: {
      chinese:
        "888 Suyuanzhuang Street, Qinghu Village, Junhe Street, Baiyun District, Guangzhou",
      english:
        "888 Suyuanzhuang Street, Qinghu Village, Junhe Street, Baiyun District, Guangzhou",
      city: "Guangzhou",
    },
    rates: {
      air: {
        deliveryDays: 7,
        notes: "Contact for current rates. Updates regularly.",
      },
      sea: {
        deliveryDays: 45,
        notes: "Contact for CBM rates.",
      },
    },
    services: {
      procurement: false,
      consolidation: true,
      inspection: false,
      customsClearing: true,
    },
    notes:
      "Shipping only. No procurement. Established Nigeria offices (Oshodi, Abuja).",
    rating: 4,
    isActive: true,
  },
  {
    name: "CavaMall",
    slug: "cavamall",
    contact: {
      whatsapp: "+234 814 993 0540",
      phone: "+234 814 993 0540",
    },
    warehouseAddress: {
      chinese: "Contact Stephen for warehouse address",
      english: "Contact Stephen for warehouse address",
      city: "Guangzhou",
    },
    rates: {
      air: {
        deliveryDays: 10,
        notes: "Contact Stephen for current rates.",
      },
    },
    services: {
      procurement: true,
      consolidation: true,
      inspection: true,
      customsClearing: true,
    },
    notes:
      "Procurement + shipping. Direct WhatsApp contact (Stephen). Festac-based Nigeria office.",
    rating: 4,
    isActive: true,
  },
];

async function seedShippingCompanies() {
  try {
    await connectDB();

    console.log("Seeding shipping companies...");

    for (const company of shippingCompanies) {
      await ShippingCompany.findOneAndUpdate({ slug: company.slug }, company, {
        upsert: true,
        new: true,
      });
      console.log(`  ✅ ${company.name}`);
    }

    console.log("Seed complete.");
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  seedShippingCompanies();
}

export default seedShippingCompanies;
