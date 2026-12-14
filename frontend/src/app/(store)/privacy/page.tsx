import type { Metadata } from "next";
import { ArticlePage, type Article } from "@/components/article-page";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "What personal data AngkorStore collects, why we collect it, how long we keep it and your rights under Cambodian law.",
  alternates: { canonical: "/privacy" },
};

const en: Article = {
  title: "Privacy policy",
  intro:
    "This policy explains what we collect when you shop with AngkorStore, why we need it and the choices you have.",
  sections: [
    {
      heading: "Data we collect",
      body: [
        "Account data: name, email address, phone number and password hash. Delivery data: recipient name, phone, address and order notes.",
        "Order data: products, amounts, payment status and delivery status. We do not store card numbers; payment providers handle them.",
        "Technical data: IP address, browser type and pages visited, used to keep the site secure and to diagnose errors.",
      ],
    },
    {
      heading: "How we use it",
      body: [
        "To process orders, arrange delivery, handle returns, prevent fraud and provide customer support.",
        "To send transactional messages such as order confirmations, delivery updates and password resets. Marketing messages are only sent when you opt in and can be stopped at any time.",
      ],
    },
    {
      heading: "Who we share it with",
      body: [
        "Delivery partners receive the recipient name, phone and address needed to deliver your parcel. Payment providers receive the amount and order reference needed to process payment.",
        "We do not sell personal data. We disclose data only where required by law or to protect the store and its customers.",
      ],
    },
    {
      heading: "Retention and security",
      body: [
        "Order and payment records are kept for accounting and warranty purposes. Account data is kept while your account is active.",
        "Passwords are hashed, API tokens are stored hashed, and administrative actions are recorded in an audit log. Traffic between your browser and the store is encrypted in production.",
      ],
    },
    {
      heading: "Your rights",
      body: [
        "You may request access to, correction of, or deletion of your personal data by contacting support. Deleting an account removes profile data but keeps anonymised order records where the law requires them.",
      ],
    },
  ],
};

const km: Article = {
  title: "គោលការណ៍ឯកជនភាព",
  intro:
    "គោលការណ៍នេះពន្យល់ពីទិន្នន័យដែលយើងប្រមូល នៅពេលអ្នកទិញទំនិញនៅ AngkorStore និងរបៀបដែលយើងប្រើប្រាស់វា។",
  sections: [
    {
      heading: "ទិន្នន័យដែលយើងប្រមូល",
      body: [
        "ព័ត៌មានគណនី៖ ឈ្មោះ អ៊ីមែល លេខទូរស័ព្ទ និងពាក្យសម្ងាត់ដែលបានធ្វើ hash។ ព័ត៌មានដឹកជញ្ជូន៖ ឈ្មោះអ្នកទទួល លេខទូរស័ព្ទ និងអាសយដ្ឋាន។",
        "ព័ត៌មានការបញ្ជាទិញ៖ ទំនិញ តម្លៃ ស្ថានភាពបង់ប្រាក់ និងការដឹកជញ្ជូន។ យើងមិនរក្សាទុកលេខកាតទេ។",
      ],
    },
    {
      heading: "របៀបប្រើប្រាស់",
      body: [
        "ដើម្បីដំណើរការការបញ្ជាទិញ ដឹកជញ្ជូន គ្រប់គ្រងការប្តូរទំនិញ និងការពារការក្លែងបន្លំ។",
        "ផ្ញើសារអំពីការបញ្ជាទិញ និងការកំណត់ពាក្យសម្ងាត់ឡើងវិញ។ សារផ្សព្វផ្សាយផ្ញើតែពេលអ្នកយល់ព្រម។",
      ],
    },
    {
      heading: "ការចែករំលែក",
      body: [
        "ដៃគូដឹកជញ្ជូនទទួលតែព័ត៌មានចាំបាច់សម្រាប់ដឹកជញ្ជូន។ អ្នកផ្តល់សេវាបង់ប្រាក់ទទួលតែចំនួនទឹកប្រាក់ និងលេខយោង។",
        "យើងមិនលក់ទិន្នន័យផ្ទាល់ខ្លួនទេ។",
      ],
    },
    {
      heading: "សិទ្ធិរបស់អ្នក",
      body: ["អ្នកអាចស្នើសុំមើល កែតម្រូវ ឬលុបទិន្នន័យផ្ទាល់ខ្លួន ដោយទាក់ទងផ្នែកជំនួយ។"],
    },
  ],
};

export default function PrivacyPage() {
  return <ArticlePage en={en} km={km} />;
}
