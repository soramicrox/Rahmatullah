interface FooterProps {
  dark?: boolean;
}

export function Footer({dark = false}: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className={
        dark
          ? 'w-full bg-[#040610] px-6 sm:px-12 lg:px-16'
          : 'mx-auto w-full max-w-7xl px-6 sm:px-12 lg:px-16'
      }
    >
      <div
        className={`mx-auto flex max-w-7xl justify-center border-t py-10 ${
          dark ? 'border-white/10' : 'border-[var(--color-border)]'
        }`}
      >
        <p
          className={`text-center text-[15px] font-medium ${
            dark ? 'text-slate-400' : 'text-[var(--color-text-secondary)]'
          }`}
        >
          &copy; {currentYear}{' '}
          <span
            className={`font-semibold ${
              dark ? 'text-[var(--color-amber)]' : 'text-[var(--color-navy)]'
            }`}
          >
            Rahmatullah
          </span>
          . All Rights Reserved.
        </p>
      </div>
    </footer>
  );
}
