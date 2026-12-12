import { cn } from "cn";

/** Pembungkus lebar konten dengan padding samping yang konsisten (pola template). */
export function Wadah({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[96rem] px-4 md:px-8 xl:px-12", className)}
      {...props}
    />
  );
}
