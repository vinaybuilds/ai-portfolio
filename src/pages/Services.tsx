import Page from "../components/Page";

const CALENDLY =
  import.meta.env.VITE_BOOKING_URL || "https://calendly.com/coldsim/outbound";

export default function Services() {
  return (
    <Page>
      <h1 className="text-[22px]">done-for-you outbound</h1>
      <p className="text-primary text-[18px] leading-7">
        you already know the mail is dying in the preview pane. $5,000/mo buys a
        dedicated account manager who writes, tests, and sends until meetings show up.
      </p>
      <p className="text-secondary">
        we keep the list, the domains, the sequences, and the reporting. you take the
        replies. no branding on the emails. no theatre on this page.
      </p>
      <ul className="text-secondary flex flex-col gap-2">
        <li>one owner. not a rotating junior.</li>
        <li>copy goes through the same simulator you just used.</li>
        <li>weekly score dump. no slide deck.</li>
      </ul>
      <a
        href={CALENDLY}
        className="self-start h-nav px-4 rounded-btn bg-btn text-btn-text font-medium inline-flex items-center"
      >
        book a call
      </a>
    </Page>
  );
}
