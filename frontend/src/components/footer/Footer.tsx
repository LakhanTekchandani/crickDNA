import { Boundary } from "./Boundary";
import { FaInstagram, FaLinkedinIn } from "react-icons/fa6";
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
    <footer className="border-t border-[#cbc9bf] bg-[#efeee6] px-[5vw] pt-10 pb-6 text-[#171c19]">
      <div className="mx-auto grid max-w-[82rem] gap-8 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr]">
        <div>
          <Link href="/" className="text-2xl font-extrabold tracking-tight">
            Crick<span className="italic text-[#982d2c]">DNA</span>
          </Link>
          <div className="mt-4 flex items-center gap-3 text-[#555c55]">
            <FaInstagram size={21} title="Instagram" />
            <FaLinkedinIn size={20} title="LinkedIn" />
            <span className="text-sm">Coming soon</span>
          </div>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-4 text-sm font-semibold">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="inline-flex min-h-11 items-center hover:text-[#982d2c] hover:underline underline-offset-4">
              {label}
            </Link>
          ))}
        </nav>
        <div className="text-sm leading-6 sm:col-span-2 lg:col-span-1">
          <h2 className="mb-2 font-bold">Terms &amp; Conditions</h2>
          <p>Use CrickDNA for personal cricket training.</p>
          <p>Share only details you have permission to use.</p>
        </div>
      </div>
      <Boundary />
      <div className="mx-auto mt-4 max-w-[82rem] border-t border-[#cbc9bf] pt-5 text-sm text-[#555c55]">
        © {new Date().getFullYear()} CrickDNA
      </div>
    </footer>
  );
}
