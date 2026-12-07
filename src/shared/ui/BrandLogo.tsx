import Image from "next/image";
import { COMPANY } from "@/shared/config/company";
import logo from "./sungwon-logo.png";

// 회사 글자 로고 (SUNGWON). 높이만 정하면 너비는 그림 비율대로
export default function BrandLogo({ height }: { height: number }) {
  return (
    <Image
      src={logo}
      alt={COMPANY.name}
      height={height}
      width={Math.round((logo.width * height) / logo.height)}
      priority
    />
  );
}
