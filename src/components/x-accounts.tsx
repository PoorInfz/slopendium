export function XAccounts({ accounts }: { accounts: { xHandle: string }[] }) {
  return (
    <ul className="mt-1 flex flex-wrap gap-x-5">
      {accounts.map(({ xHandle }) => (
        <li key={xHandle}>
          <a
            href={`https://x.com/${xHandle}`}
            target="_blank"
            rel="noopener noreferrer"
            className="link inline-block py-1 font-semibold"
          >
            @{xHandle}
          </a>
        </li>
      ))}
    </ul>
  );
}
