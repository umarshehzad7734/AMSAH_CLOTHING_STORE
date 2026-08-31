import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PolicyNotice, Prose } from "@/components/layout/prose";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = {
  title: "Size Guide",
  description: "Measurements for AMSAH women's, girls', boys' and kids' clothing.",
  alternates: { canonical: "/size-guide" },
};

export default function SizeGuidePage() {
  return (
    <>
      <PageHeader
        eyebrow="Customer care"
        title="Size guide"
        description="All measurements are in inches and describe the body, not the garment."
        breadcrumbs={[{ label: "Size guide" }]}
      />
      <div className="container-amsah py-10 sm:py-14">
        <Prose>
          <PolicyNotice />

          <Alert tone="info" className="mb-8">
            Unsure between two sizes? Message us with your measurements and we will tell you which
            one to take. We would much rather do that than process an exchange.
          </Alert>

          <h2>Women</h2>
          <table>
            <thead>
              <tr>
                <th>Size</th>
                <th>Bust</th>
                <th>Waist</th>
                <th>Hip</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>XS</td><td>32&quot;</td><td>26&quot;</td><td>35&quot;</td></tr>
              <tr><td>S</td><td>34&quot;</td><td>28&quot;</td><td>37&quot;</td></tr>
              <tr><td>M</td><td>36&quot;</td><td>30&quot;</td><td>39&quot;</td></tr>
              <tr><td>L</td><td>38&quot;</td><td>32&quot;</td><td>41&quot;</td></tr>
              <tr><td>XL</td><td>40&quot;</td><td>34&quot;</td><td>43&quot;</td></tr>
            </tbody>
          </table>
          <p>
            Unstitched suits are sold as fabric only and carry a single &ldquo;One Size&rdquo;
            option. The fabric lengths for each piece are listed on the product page.
          </p>

          <h2>Girls and boys</h2>
          <table>
            <thead>
              <tr>
                <th>Size</th>
                <th>Height</th>
                <th>Chest</th>
                <th>Waist</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>2–3Y</td><td>36–39&quot;</td><td>21&quot;</td><td>20&quot;</td></tr>
              <tr><td>4–5Y</td><td>40–43&quot;</td><td>23&quot;</td><td>21&quot;</td></tr>
              <tr><td>6–7Y</td><td>44–47&quot;</td><td>25&quot;</td><td>22&quot;</td></tr>
              <tr><td>8–9Y</td><td>48–51&quot;</td><td>27&quot;</td><td>24&quot;</td></tr>
              <tr><td>10–11Y</td><td>52–55&quot;</td><td>29&quot;</td><td>26&quot;</td></tr>
            </tbody>
          </table>

          <h2>Baby and toddler</h2>
          <table>
            <thead>
              <tr>
                <th>Size</th>
                <th>Height</th>
                <th>Weight</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>0–3M</td><td>up to 24&quot;</td><td>up to 6 kg</td></tr>
              <tr><td>3–6M</td><td>24–26&quot;</td><td>6–8 kg</td></tr>
              <tr><td>6–12M</td><td>26–30&quot;</td><td>8–10 kg</td></tr>
              <tr><td>12–18M</td><td>30–32&quot;</td><td>10–11 kg</td></tr>
              <tr><td>18–24M</td><td>32–34&quot;</td><td>11–12.5 kg</td></tr>
            </tbody>
          </table>

          <h2>How to measure</h2>
          <ul>
            <li>
              <strong>Bust / chest</strong> — around the fullest part, keeping the tape level and
              not pulled tight.
            </li>
            <li>
              <strong>Waist</strong> — around the narrowest part of the natural waist.
            </li>
            <li>
              <strong>Hip</strong> — around the fullest part, roughly eight inches below the waist.
            </li>
            <li>
              <strong>Height</strong> — standing straight against a wall without shoes.
            </li>
          </ul>

          <h2>A note on fit</h2>
          <p>
            Our pieces are cut with a little room to move rather than close to the body. If you
            prefer a fitted look, take the size below; if you like it loose, take the size above.
            Handwork and embroidery can also make a garment sit slightly differently.
          </p>
        </Prose>
      </div>
    </>
  );
}
