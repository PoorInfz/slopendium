// Privacy, rules and contact. Kept apart from the other texts because they're long
// and only their own pages need them. The body of each section is Markdown.
type LegalPage = { title: string; intro: string; sections: { title: string; body: string }[] };

export type LegalTexts = {
  updated: string;
  // Who is responsible for the site, depending on whether LEGAL_NAME is set.
  owner: { named: string; unnamed: string };
  privacy: LegalPage;
  rules: LegalPage;
  contact: {
    title: string;
    intro: string;
    email: string;
    x: string;
    none: string;
    reportTitle: string;
    report: string;
    passwordTitle: string;
    password: string;
  };
};

export const en: LegalTexts = {
  updated: "Last updated: {date}",
  owner: {
    named: "**{name}** runs {app} and is responsible for your data. You can reach them through the [contact page](/contact).",
    unnamed: "The people who run {app} are responsible for your data. You can reach them through the [contact page](/contact).",
  },
  privacy: {
    title: "Privacy",
    intro: "What {app} knows about you, what it's for and how to delete it.",
    sections: [
      { title: "Who is responsible", body: "{owner}" },
      {
        title: "What we keep",
        body: `- **Your account:** username, email, sign-up date and your password in encrypted form. Nobody can read it, not even us. If you log in with GitHub or GitLab, we also keep your identifier there and the address of your profile picture.
- **What you choose to share:** your profile, X account, links, games, images, ideas, votes, reviews and messages.
- **What you play while logged in:** which games you've launched, the first and last day, and on how many different days. We use it for the "Most returned to" ranking, which only shows totals.
- **Your IP address:** for about a day, to stop password guessing, spam and inflated play counts.

You can browse without an account. In that case we only count the play, not who you are.`,
      },
      {
        title: "What everyone can see",
        body: "Your username, your profile and everything you publish. Your email is only visible to you and the admins. Your votes only show up as totals.",
      },
      {
        title: "What we don't do",
        body: "We don't sell your data, show ads, use analytics services or make automated decisions about you.",
      },
      {
        title: "Why we're allowed to",
        body: `- **To provide the service you asked for:** your account and what you publish.
- **Because we have a legitimate interest in keeping the site safe and useful:** IP addresses, reports and play counts. You can object by writing to us.`,
      },
      {
        title: "Who else is involved",
        body: `- **Cloudflare** delivers the site and protects it, so all traffic goes through it, including your IP address. It's a US company and may process data outside the European Economic Area under its data processing agreement.
- **The server's hosting provider**, where the database and images are kept.
- **GitHub and GitLab**, only if you use them to log in. We also ask them for public details of the repositories linked here, without sending anything about you.
- **Roblox and Steam**, for games here that are also there. Our server asks them for their public figures, without sending anything about you.
- **Other websites:** some descriptions and profile pictures load images from other servers, which will see your IP address. Games open on their creators' own sites, with their own rules.

We'll also hand over data if the law requires it.`,
      },
      {
        title: "Cookies",
        body: `Only the ones the site needs to work, so there's no banner:

- \`sl_session\`: keeps you logged in, for 30 days.
- \`sl_lang\` and \`sl_theme\`: remember your language and light or dark mode, for a year.
- When you log in with GitHub or GitLab, a temporary one that lasts 10 minutes.

Cloudflare may add its own security cookies.`,
      },
      {
        title: "How long we keep it",
        body: `Until you delete it. In [your account settings](/settings) you can delete the whole account: your profile, games, images, ideas, votes, reviews and messages go with it. Messages that have replies stay in place, but empty and unsigned.

Deleted data can remain in our backups for around two weeks.`,
      },
      {
        title: "Your rights",
        body: `You can ask for a copy of your data, correct it, delete it, take it elsewhere, or limit or object to its use. Many of these you can do yourself from your account. For the rest, use the [contact page](/contact). We'll reply within a month.

If you think we've handled your data badly, you can complain to your country's data protection authority. In Spain, that's the [AEPD](https://www.aepd.es).`,
      },
      { title: "Minimum age", body: "You need to be at least 16 to create an account." },
      { title: "Changes", body: "If we change something important, we'll announce it on the site before it applies." },
    ],
  },
  rules: {
    title: "Rules",
    intro: "The short version: upload what's yours, tell the truth about it and treat people well.",
    sections: [
      {
        title: "What you can upload",
        body: `Games made with the help of AI, finished or not, and ideas for making them. They don't have to be open source.

They have to be yours, or you need permission from whoever made them. That includes the code, art, music and brands you use.`,
      },
      {
        title: "What's not allowed",
        body: `- Anything illegal, and any sexual content involving minors.
- Explicit sexual content.
- Hate, threats, harassment or other people's private information.
- Malware, scams, or links that lead somewhere other than what they say.
- Pretending to be someone else, or presenting someone else's work as your own.
- Spam, or using several accounts to push up votes or plays.`,
      },
      {
        title: "Games with crypto",
        body: `If your game uses tokens, NFTs or a wallet, say so when you upload it and answer the questions truthfully. Hiding it is a reason to remove the game.

The risk level is worked out from what the creator declares. {app} doesn't verify it and it isn't financial advice. Never put in money you can't afford to lose.`,
      },
      {
        title: "Your work is still yours",
        body: "Publishing here doesn't give us your game. You only allow us to show on {app} what you upload, such as the text and images, for as long as it's published. The license you choose decides what others can do with it.",
      },
      {
        title: "Other people's games",
        body: "They belong to their creators and open on their own sites. We don't review their code or answer for what happens there. Be as careful as with any other link.",
      },
      {
        title: "Reports and removals",
        body: `If you see something that breaks these rules, use the **Report** button next to it. If someone has uploaded your work without permission, write to us through the [contact page](/contact) with a link to it and to your original.

A person looks at the reports. We can hide or remove content and close accounts that break the rules. If it happens to you and you disagree, write to us: we'll tell you why and look at it again.`,
      },
      {
        title: "Your account",
        body: "You need to be at least 16. Look after your password and don't share it. You can delete your account whenever you like from [settings](/settings).",
      },
      {
        title: "The service",
        body: `{app} is free. We do our best, but we can't promise that it will always work or that nothing will ever be lost, so keep your own copy of what you upload. Nothing here takes away the rights the law gives you.

If we change these rules in an important way, we'll announce it on the site before they apply.`,
      },
    ],
  },
  contact: {
    title: "Contact",
    intro: "For questions about the site, your data or something that shouldn't be here.",
    email: "Email",
    x: "On X",
    none: "The admins haven't added a way to contact them yet.",
    reportTitle: "To report a game or a message",
    report: "The quickest way is the Report button next to it.",
    passwordTitle: "If you've forgotten your password",
    password: "Tell us your username. We'll send a link to choose a new one to the email you signed up with.",
  },
};
