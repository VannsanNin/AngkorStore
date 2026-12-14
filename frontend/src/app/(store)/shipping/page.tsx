import type { Metadata } from "next";
import { ArticlePage, type Article } from "@/components/article-page";

export const metadata: Metadata = {
  title: "Shipping and delivery",
  description:
    "Delivery zones, fees and timelines for Phnom Penh and the provinces. Same-day delivery in Phnom Penh, 1–4 days nationwide.",
  alternates: { canonical: "/shipping" },
};

const en: Article = {
  title: "Shipping and delivery",
  intro:
    "We deliver across Cambodia. Fees depend on your zone and are shown before you confirm the order.",
  sections: [
    {
      heading: "Delivery times",
      body: [
        "Phnom Penh: same-day for orders placed before 3pm, otherwise next working day.",
        "Provincial towns: 1–3 working days. Remote districts: up to 4 working days.",
        "Orders are dispatched after payment confirmation. Cash-on-delivery orders are confirmed by phone before dispatch.",
      ],
    },
    {
      heading: "Delivery fees",
      body: [
        "The fee for your delivery zone is calculated at checkout. Orders above the free-shipping threshold pay no delivery fee.",
        "If your address is outside a listed zone, contact us and we will quote a delivery fee before dispatch.",
      ],
    },
    {
      heading: "Tracking",
      body: [
        "Every order has a tracking number once it is handed to the delivery partner. Track it from your account or with the order number.",
        "Please ensure your phone is reachable — drivers call before delivery.",
      ],
    },
    {
      heading: "Failed deliveries",
      body: [
        "If a delivery fails because the address or phone number is incorrect, we will contact you to reschedule. Repeated failed deliveries may be returned to the store and refunded minus delivery costs.",
      ],
    },
  ],
};

const km: Article = {
  title: "ការដឹកជញ្ជូន",
  intro: "យើងដឹកជញ្ជូនពេញកម្ពុជា។ ថ្លៃដឹកជញ្ជូនអាស្រ័យលើតំបន់ និងបង្ហាញមុនពេលបញ្ជាក់ការបញ្ជាទិញ។",
  sections: [
    {
      heading: "រយៈពេលដឹកជញ្ជូន",
      body: [
        "ភ្នំពេញ៖ ថ្ងៃតែមួយប្រសិនបើបញ្ជាមុនម៉ោង ៣ រសៀល។",
        "ខេត្ត៖ ១–៣ ថ្ងៃធ្វើការ។ តំបន់ឆ្ងាយ៖ រហូតដល់ ៤ ថ្ងៃធ្វើការ។",
      ],
    },
    {
      heading: "ថ្លៃដឹកជញ្ជូន",
      body: [
        "ថ្លៃដឹកជញ្ជូនត្រូវគណនាតាមតំបន់ពេលបង់ប្រាក់។ ការបញ្ជាទិញលើសកម្រិតកំណត់ ដឹកជញ្ជូនឥតគិតថ្លៃ។",
      ],
    },
    {
      heading: "ការតាមដាន",
      body: [
        "ការបញ្ជាទិញនីមួយៗមានលេខតាមដាន ពេលបានប្រគល់ឱ្យដៃគូដឹកជញ្ជូន។ សូមរក្សាទូរស័ព្ទឱ្យអាចទាក់ទងបាន។",
      ],
    },
  ],
};

export default function ShippingPage() {
  return <ArticlePage en={en} km={km} />;
}
