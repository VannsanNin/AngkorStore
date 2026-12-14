import type { Metadata } from "next";
import { ArticlePage, type Article } from "@/components/article-page";

export const metadata: Metadata = {
  title: "About us",
  description:
    "AngkorStore is a Cambodia-first online store offering genuine products, fair prices, KHQR payments and fast nationwide delivery.",
  alternates: { canonical: "/about" },
};

const en: Article = {
  title: "About AngkorStore",
  intro:
    "AngkorStore is a Cambodian online store built for local shoppers. We bring together trusted brands across electronics, fashion, beauty, home and groceries, with prices in US dollars and Khmer riel.",
  sections: [
    {
      heading: "Our mission",
      body: [
        "Make online shopping in Cambodia simple, safe and affordable. Every product is sourced from a verified supplier and checked before it ships.",
        "We publish honest prices, real stock levels and verified customer reviews so you can decide with confidence.",
      ],
    },
    {
      heading: "How we deliver",
      body: [
        "Orders in Phnom Penh are delivered the same day when placed before 3pm. Other provinces arrive within 1–4 working days through our delivery partners.",
        "You can track every order from your account or with your order number on the tracking page.",
      ],
    },
    {
      heading: "How you pay",
      body: [
        "Choose cash on delivery, KHQR/Bakong, ABA PayWay or Wing. Online payments are confirmed by signed webhooks, so your order is only marked paid when the bank confirms it.",
        "All prices are charged in US dollars. The riel total is shown for convenience and follows the daily reference rate.",
      ],
    },
    {
      heading: "Customer care",
      body: [
        "Our team replies within one business day. Reach us through the contact page, by email or by phone during business hours.",
      ],
    },
  ],
};

const km: Article = {
  title: "អំពី AngkorStore",
  intro:
    "AngkorStore គឺជាហាងអនឡាញកម្ពុជា ដែលបង្កើតឡើងសម្រាប់អ្នកទិញក្នុងស្រុក។ យើងផ្តល់ជូនម៉ាកល្បីៗ ទំនិញអេឡិចត្រូនិក សម្លៀកបំពាក់ សម្ផស្ស គ្រឿងសង្ហារឹម និងគ្រឿងទេស ជាមួយតម្លៃជាដុល្លារ និងរៀល។",
  sections: [
    {
      heading: "បេសកកម្មរបស់យើង",
      body: [
        "ធ្វើឱ្យការទិញទំនិញតាមអនឡាញនៅកម្ពុជា មានភាពងាយស្រួល សុវត្ថិភាព និងតម្លៃសមរម្យ។ ទំនិញទាំងអស់មកពីអ្នកផ្គត់ផ្គង់ដែលបានផ្ទៀងផ្ទាត់។",
      ],
    },
    {
      heading: "ការដឹកជញ្ជូន",
      body: [
        "ការបញ្ជាទិញនៅភ្នំពេញ អាចដឹកជញ្ជូនថ្ងៃតែមួយ ប្រសិនបើបញ្ជាមុនម៉ោង ៣ រសៀល។ ខេត្តផ្សេងទៀត ដល់ក្នុងរយៈពេល ១–៤ ថ្ងៃធ្វើការ។",
        "អ្នកអាចតាមដានការបញ្ជាទិញតាមគណនី ឬតាមលេខបញ្ជាទិញ។",
      ],
    },
    {
      heading: "ការបង់ប្រាក់",
      body: [
        "ជ្រើសរើសបង់ប្រាក់ពេលទទួលទំនិញ KHQR/Bakong ABA PayWay ឬ Wing។ ការបង់ប្រាក់តាមអនឡាញ ត្រូវបានបញ្ជាក់ដោយ webhook ដែលមានហត្ថលេខា។",
        "តម្លៃទាំងអស់គិតជាដុល្លារអាមេរិក។ តម្លៃរៀលបង្ហាញសម្រាប់ភាពងាយស្រួល។",
      ],
    },
  ],
};

export default function AboutPage() {
  return <ArticlePage en={en} km={km} />;
}
