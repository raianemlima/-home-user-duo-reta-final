import { describe, expect, it } from "vitest";
import { recommendedFormat } from "@/components/staff/ContentPanel";

describe("formato indicado no envio de material", () => {
  it("ebook vai em PDF", () => {
    expect(recommendedFormat("ebook-direito-penal")).toMatchObject({ ext: "pdf", label: "PDF" });
  });
  it("Vade Esperto vai em Word", () => {
    expect(recommendedFormat("vade-esperto-cpp")).toMatchObject({ ext: "docx", label: "Word (.docx)" });
  });
});
