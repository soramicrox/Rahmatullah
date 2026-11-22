export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mx-auto w-full max-w-7xl px-6 sm:px-12 lg:px-16">
      <div className="flex justify-center border-t border-[#dfe4ec] py-10">
        <p className="text-center text-[15px] font-medium text-[#1e2430]">
          &copy; {currentYear}{' '}
          <span className="font-semibold text-[#0f2447]">Rahmatullah</span>. All
          Rights Reserved.
        </p>
      </div>
    </footer>
  );
}
