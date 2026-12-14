import type { Metadata } from "next";
import { ArticlePage, type Article } from "@/components/article-page";

export const metadata: Metadata = {
  title: "Returns policy",
  description:
    "Return unused items within 7 days, faulty items under warranty. How to start a return at AngkorStore.",
  alternates: { canonical: "/returns" },
};

const en: Article = {
  title: "Returns policy",
  intro:
    "If something is not right, contact us within 7 days of delivery and we will help.",
  sections: [
    {
      heading: "Eligible returns",
      body: [
        "Unused products in original packaging with all accessories can be returned within 7 days of delivery.",
        "Faulty products are covered by the manufacturer warranty and may be repaired or replaced.",
      ],
    },
    {
      heading: "Not eligible",
      body: [
        "Used or damaged items caused after delivery, personal-care products that have been opened, and final-sale items cannot be returned unless faulty.",
        "For hygiene and safety reasons, underwear, earrings and opened cosmetics are non-returnable.",
      ],
    },
    {
      heading: "How to start a return",
      body: [
        "Contact support with your order number, the item and photos showing the issue. We will confirm whether to return the item to our Phnom Penh warehouse or to a partner location.",
        "Once the item is received and checked, refunds are issued to the original payment method within 5 business days. Cash-on-delivery refunds are made by bank transfer.",
      ],
    },
    {
      heading: "Delivery costs",
      body: [
        "For faulty or incorrect items we cover return delivery. For change-of-mind returns, the original delivery fee is not refunded and return delivery is paid by the customer.",
      ],
    },
  ],
};

const km: Article = {
  title: "គោលការណ៍ប្តូរទំនិញ",
  intro: "ប្រសិនបើមានបញ្ហា សូមទាក់ទងយើងក្នុងរយៈពេល ៧ ថ្ងៃបន្ទាប់ពីទទួលទំនិញ។",
  sections: [
    {
      heading: "ទំនិញដែលអាចប្តូរវិញ",
      body: [
        "ទំនិញមិនបានប្រើ មានវេចខ្ចប់ដើម និងគ្រឿងបន្លាស់ពេញលេញ អាចប្តូរវិញក្នុងរយៈពេល ៧ ថ្ងៃ។",
        "ទំនិញខូចមានការធានាពីក្រុមហ៊ុនផលិត។",
      ],
    },
    {
      heading: "មិនអាចប្តូរវិញ",
      body: [
        "ទំនិញបានប្រើ ឬខូចខាតក្រោយការដឹកជញ្ជូន និងផលិតផលថែរក្សាផ្ទាល់ខ្លួនដែលបានបើក មិនអាចប្តូរវិញបានទេ លើកលែងតែខូច។",
      ],
    },
    {
      heading: "របៀបចាប់ផ្តើមប្តូរ",
      body: [
        "ទាក់ទងផ្នែកជំនួយ ជាមួយលេខបញ្ជាទិញ និងរូបភាពបង្ហាញបញ្ហា។ យើងនឹងណែនាំពីរបៀបប្រគល់ទំនិញមកវិញ។",
        "បន្ទាប់ពីពិនិត្យរួច ការសងប្រាក់វិញត្រូវបានធ្វើក្នុងរយៈពេល ៥ ថ្ងៃធ្វើការ។",
      ],
    },
  ],
};

export default function ReturnsPage() {
  return <ArticlePage en={en} km={km} />;
}
