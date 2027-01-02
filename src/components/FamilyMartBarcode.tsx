import Barcode from "react-barcode";
import { printedCardNumber } from "@/lib/familymart";

interface FamilyMartBarcodeProps {
  card: string;
  pin: string | null;
  /** 全螢幕結帳用 */
  large?: boolean;
}

/**
 * v2.45.0 全家禮物卡的兩條條碼：跟實體卡一樣畫成 Code 39，卡號在上、密碼在下。
 * 左右各留 10 個單位的空白，掃描槍才認得出頭尾。
 */
export default function FamilyMartBarcode({ card, pin, large = false }: FamilyMartBarcodeProps) {
  const bar = (value: string, text: string) => (
    <Barcode
      value={value}
      text={text}
      format="CODE39"
      className="max-w-full h-auto"
      width={3}
      height={large ? 110 : 160}
      fontSize={large ? 20 : 36}
      margin={0}
      marginBottom={large ? 8 : 14} // 中文字比數字低，不留空間會被切掉
      marginLeft={30}
      marginRight={30}
      background="#ffffff"
      lineColor="#000000"
      fontOptions="bold"
    />
  );
  return (
    <div className={`w-full flex flex-col items-center ${large ? "gap-5" : "gap-6"}`}>
      {bar(card, `卡號 ${printedCardNumber(card)}`)}
      {pin && bar(pin, `密碼 ${pin}`)}
    </div>
  );
}
