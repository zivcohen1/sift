/** Side panel shown next to the app on wide screens (hidden below 1024px by styles.css). */
export function AboutPanel() {
  return (
    <aside className="about" aria-label="About Sift">
      <div className="about-inner">
        <div className="about-brand">
          <img src="/icon.svg" alt="" width={36} height={36} />
          <span>Sift</span>
        </div>
        <h2 className="about-title">Check any food label against your restrictions.</h2>
        <p className="about-lead">
          Scan or type a barcode. Sift checks the ingredients against your allergies, diet, and kosher or halal rules.
        </p>
        <ol className="about-steps">
          <li>
            <strong>Set your restrictions</strong>
            <p>Allergies and intolerances, diets, kosher or halal, and the certifiers you trust.</p>
          </li>
          <li>
            <strong>Scan or type a barcode</strong>
            <p>Use your phone's camera, or type the digits under the bars.</p>
          </li>
          <li>
            <strong>Read the verdict</strong>
            <p>See what conflicts, and which ingredient caused it.</p>
            <span className="about-tags" aria-hidden="true">
              <span className="tag avoid">Avoid</span>
              <span className="tag caution">Caution</span>
              <span className="tag not_sure">Not sure</span>
              <span className="tag good">OK</span>
            </span>
          </li>
        </ol>
        <ul className="about-facts">
          <li>
            <b>Private.</b> Your restrictions stay in this browser. Only the barcode number is sent.
          </li>
          <li>
            <b>Sources.</b> Open Food Facts and USDA FoodData Central.
          </li>
          <li>
            <b>Not advice.</b> Sift is not medical or religious advice. Always check the package.
          </li>
        </ul>
      </div>
    </aside>
  );
}
