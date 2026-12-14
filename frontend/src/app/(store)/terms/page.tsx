import type { Metadata } from "next";
import { ArticlePage, type Article } from "@/components/article-page";

export const metadata: Metadata = {
  title: "Terms of service",
  description:
    "The terms that apply when you browse, order and pay on AngkorStore.",
  alternates: { canonical: "/terms" },
};

const en: Article = {
  title: "Terms of service",
  intro:
    "By using AngkorStore you agree to these terms. Please read them before placing an order.",
  sections: [
    {
      heading: "Orders and pricing",
      body: [
        "An order is an offer to buy. We confirm it after payment authorisation or, for cash on delivery, after a confirmation call.",
        "Prices are shown in US dollars with a riel reference. If a price or stock level is wrong, we may cancel the order and refund any amount paid.",
      ],
    },
    {
      heading: "Payment",
      body: [
        "Online payments are processed by KHQR/Bakong, ABA PayWay and Wing. Cash on delivery is available in supported zones.",
        "Payments are only considered complete when confirmed by the provider. Reserved stock is released if payment is not completed within the payment window.",
      ],
    },
    {
      heading: "Delivery and risk",
      body: [
        "Delivery estimates are not guarantees. Risk passes to you on delivery. Please inspect the parcel and report damage within 48 hours.",
      ],
    },
    {
      heading: "Accounts",
      body: [
        "Keep your password and API session secure. You are responsible for activity under your account. We may suspend accounts used for fraud or abuse.",
      ],
    },
    {
      heading: "Liability and law",
      body: [
        "Our liability is limited to the value of the affected order, except where the law requires otherwise. These terms are governed by the laws of the Kingdom of Cambodia.",
      ],
    },
  ],
};

const km: Article = {
  title: "លក្ខខណ្ឌប្រើប្រាស់",
  intro: "ការប្រើប្រាស់ AngkorStore មានន័យថាអ្នកយល់ព្រមនឹងលក្ខខណ្ឌទាំងនេះ។",
  sections: [
    {
      heading: "ការបញ្ជាទិញ និងតម្លៃ",
      body: [
        "ការបញ្ជាទិញគឺជាការស្នើទិញ។ យើងបញ្ជាក់បន្ទាប់ពីការបង់ប្រាក់ ឬការហៅបញ្ជាក់សម្រាប់ការបង់ប្រាក់ពេលទទួល។",
        "តម្លៃបង្ហាញជាដុល្លារ ជាមួយតម្លៃរៀលយោង។ ប្រសិនបើតម្លៃ ឬស្តុកមានកំហុស យើងអាចបោះបង់ការបញ្ជាទិញ និងសងប្រាក់វិញ។",
      ],
    },
    {
      heading: "ការបង់ប្រាក់",
      body: [
        "ការបង់ប្រាក់តាមអនឡាញ ដំណើរការតាម KHQR/Bakong ABA PayWay និង Wing។ ការបង់ប្រាក់ពេលទទួលមានតាមតំបន់គាំទ្រ។",
      ],
    },
    {
      heading: "ការដឹកជញ្ជូន",
      body: [
        "រយៈពេលដឹកជញ្ជូនជាការប៉ាន់ស្មាន។ សូមពិនិត្យទំនិញពេលទទួល និងរាយការណ៍ពីការខូចខាតក្នុងរយៈពេល ៤៨ ម៉ោង។",
      ],
    },
    {
      heading: "គណនី",
      body: ["សូមរក្សាពាក្យសម្ងាត់ឱ្យមានសុវត្ថិភាព។ អ្នកទទួលខុសត្រូវលើសកម្មភាពក្នុងគណនីរបស់អ្នក។"],
    },
  ],
};

export default function TermsPage() {
  return <ArticlePage en={en} km={km} />;
}
