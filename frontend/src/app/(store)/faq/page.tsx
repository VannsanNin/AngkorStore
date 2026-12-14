import type { Metadata } from "next";
import { ArticlePage, type Article } from "@/components/article-page";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description:
    "Answers about ordering, delivery, payment with KHQR or cash on delivery, returns and warranty at AngkorStore.",
  alternates: { canonical: "/faq" },
};

const en: Article = {
  title: "Frequently asked questions",
  intro: "Quick answers about ordering, delivery, payment and returns.",
  sections: [
    {
      heading: "How do I place an order?",
      body: [
        "Add products to your cart, open the cart and continue to checkout. Enter your phone number and delivery address, choose a payment method and confirm.",
        "You can check out as a guest, but creating an account lets you track orders, save addresses and review delivered items.",
      ],
    },
    {
      heading: "Which payment methods do you accept?",
      body: [
        "Cash on delivery, KHQR/Bakong, ABA PayWay and Wing. Card payments are processed by the provider; AngkorStore never stores your card details.",
        "Online payments are confirmed automatically. If a bank confirmation is delayed, your order stays pending and the stock remains reserved until the provider responds.",
      ],
    },
    {
      heading: "How much is delivery?",
      body: [
        "Delivery starts at the zone fee shown at checkout. Orders above the free-shipping threshold ship free.",
        "Phnom Penh orders placed before 3pm are usually delivered the same day. Provincial orders take 1–4 working days.",
      ],
    },
    {
      heading: "Can I cancel or change an order?",
      body: [
        "You can cancel an order while it is pending or confirmed from your account. After it has been packed or shipped, contact support.",
        "To change an address or phone number, contact us as soon as possible with your order number.",
      ],
    },
    {
      heading: "What is the return policy?",
      body: [
        "Unused items in original packaging can be returned within 7 days of delivery. Faulty items are covered by the manufacturer warranty.",
        "See the returns page for the full process and exclusions.",
      ],
    },
    {
      heading: "How do I track my order?",
      body: [
        "Use the tracking page with your order number, or open the order in your account. Tracking updates appear as the delivery partner scans the parcel.",
      ],
    },
  ],
};

const km: Article = {
  title: "សំណួរញឹកញាប់",
  intro: "ចម្លើយខ្លីៗអំពីការបញ្ជាទិញ ការដឹកជញ្ជូន ការបង់ប្រាក់ និងការប្តូរទំនិញ។",
  sections: [
    {
      heading: "តើខ្ញុំបញ្ជាទិញដោយរបៀបណា?",
      body: [
        "បន្ថែមទំនិញទៅកន្ត្រក បន្ទាប់មកបន្តទៅបង់ប្រាក់។ បញ្ចូលលេខទូរស័ព្ទ អាសយដ្ឋានដឹកជញ្ជូន ជ្រើសរើសវិធីបង់ប្រាក់ ហើយបញ្ជាក់។",
        "អ្នកអាចទិញដោយមិនចូលគណនី ប៉ុន្តែការបង្កើតគណនីជួយឱ្យតាមដានការបញ្ជាទិញ និងរក្សាអាសយដ្ឋាន។",
      ],
    },
    {
      heading: "តើទទួលការបង់ប្រាក់បែបណា?",
      body: [
        "បង់ប្រាក់ពេលទទួលទំនិញ KHQR/Bakong ABA PayWay និង Wing។ AngkorStore មិនរក្សាទុកព័ត៌មានកាតរបស់អ្នកទេ។",
      ],
    },
    {
      heading: "តើការដឹកជញ្ជូនថ្លៃប៉ុន្មាន?",
      body: [
        "ថ្លៃដឹកជញ្ជូនចាប់ផ្តើមតាមតំបន់ដែលបង្ហាញពេលបង់ប្រាក់។ ការបញ្ជាទិញលើសពីកម្រិតកំណត់ ដឹកជញ្ជូនឥតគិតថ្លៃ។",
      ],
    },
    {
      heading: "តើអាចបោះបង់ការបញ្ជាទិញបានទេ?",
      body: [
        "អ្នកអាចបោះបង់នៅពេលការបញ្ជាទិញកំពុងរង់ចាំ ឬបានបញ្ជាក់។ បន្ទាប់ពីបានផ្ញើរួច សូមទាក់ទងផ្នែកជំនួយ។",
      ],
    },
    {
      heading: "គោលការណ៍ប្តូរទំនិញ?",
      body: [
        "ទំនិញមិនបានប្រើ និងមានវេចខ្ចប់ដើម អាចប្តូរវិញក្នុងរយៈពេល ៧ ថ្ងៃ។ ទំនិញខូចមានការធានាពីក្រុមហ៊ុនផលិត។",
      ],
    },
  ],
};

export default function FaqPage() {
  return <ArticlePage en={en} km={km} />;
}
