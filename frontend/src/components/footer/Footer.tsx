import Link from "next/link";

const links = [
  ["Home", "/"],
  ["Training", "/training"],
  ["Assessment", "/assessment"],
  ["About", "/about"],
  ["Contact", "/contact"],
];

export function Footer() {
  return (
    <footer className="border-t border-[#cbc9bf] bg-[#efeee6] px-[5vw] py-8 text-[#171c19]">
      <div className="mx-auto flex max-w-[82rem] flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <div>
          <Link href="/" className="text-2xl font-extrabold tracking-tight">
            Crick<span className="italic text-[#982d2c]">DNA</span>
          </Link>
          <p className="mt-1 text-sm text-[#555c55]">© {new Date().getFullYear()} CrickDNA</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 text-sm font-semibold">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="inline-flex min-h-11 items-center hover:text-[#982d2c] hover:underline underline-offset-4">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
