import { cn } from "@/lib/cn";
import { STORE } from "@/lib/store";

const MARK_L = "M18 0H38A18 18 0 0 1 56 18V94A18 18 0 0 0 74 112H150A18 18 0 0 1 168 130V150A18 18 0 0 1 150 168H18A18 18 0 0 1 0 150V18A18 18 0 0 1 18 0Z";
const WORD = "M383 116H401C406.333 116 409 118.667 409 124V260C409 265.333 406.333 268 401 268H383C377.667 268 375 265.333 375 260V124C375 118.667 377.667 116 383 116Z M488 157C503 157 514 163 522 173V167C522 162.333 524.333 160 529 160H547C552.333 160 555 162.667 555 168V260C555 265.333 552.333 268 547 268H529C524.333 268 522 265.667 522 261V255C514 265 503 271 488 271C456 271 435 248 435 214C435 180 456 157 488 157ZM496 186C480 186 469 197 469 214C469 231 480 242 496 242C512 242 523 231 523 214C523 197 512 186 496 186Z M587 160H605C610.333 160 613 162.667 613 168V179C622 164 634 158 650 158C655.333 158 658 160.667 658 166V185C658 190.333 655.333 193 650 193H645C625 193 614 205 614 226V260C614 265.333 611.333 268 606 268H587C581.667 268 579 265.333 579 260V168C579 162.667 581.667 160 587 160Z M686 160H704C709.333 160 712 162.667 712 168V260C712 265.333 709.333 268 704 268H686C680.667 268 678 265.333 678 260V168C678 162.667 680.667 160 686 160Z M695 149C705.493 149 714 140.493 714 130C714 119.507 705.493 111 695 111C684.507 111 676 119.507 676 130C676 140.493 684.507 149 695 149Z M788 157C805 157 820 161 832 168C836 170.667 836.667 174.333 834 179L827 191C825 195 821.667 195.667 817 193C807 187 797 184 788 184C777 184 771 187 771 192C771 198 779 200 794 203C819 208 838 216 838 237C838 259 819 272 789 272C770 272 752 267 738 257C734.667 254.333 734.333 251 737 247L745 234C747.667 230 751 229.333 755 232C766 240 779 245 790 245C801 245 807 242 807 237C807 232 800 229 784 226C760 221 741 214 741 192C741 170 760 157 788 157Z";

/** Simbol Laris: huruf L dengan satu kotak di lekukannya. Radius sudut keduanya sama. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 168 168" className={cn("size-7 shrink-0", className)} aria-hidden>
      <path d={MARK_L} fill="#ea580c" />
      <rect x="76" width="92" height="92" rx="18" fill="#fdba74" />
    </svg>
  );
}

/** Logo lengkap: simbol dan tulisan "laris". */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 700 168" className={cn("h-7 w-auto shrink-0", className)} role="img" aria-label={STORE.app}>
      <path d={MARK_L} fill="#ea580c" />
      <rect x="76" width="92" height="92" rx="18" fill="#fdba74" />
      <path d={WORD} transform="translate(-139 -108)" fill="#1b1f27" fillRule="evenodd" clipRule="evenodd" />
    </svg>
  );
}

/** Logo Laris dengan nama toko yang sedang memakainya di bawahnya. */
export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  if (compact) return <Wordmark className={cn("h-6", className)} />;
  return (
    <span className={cn("flex flex-col items-start gap-1.5", className)}>
      <Wordmark />
      <span className="text-xs text-ink-3">{STORE.name}</span>
    </span>
  );
}
