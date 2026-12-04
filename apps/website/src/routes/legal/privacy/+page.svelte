<script lang="ts">
  import LegalPage from '#lib/components/LegalPage.svelte'
</script>

<svelte:head>
  <title>Privacy policy · Pencilt</title>
  <link rel="canonical" href="https://pencilt.com/legal/privacy/" />
</svelte:head>

<LegalPage title="Privacy policy" updated="November 2026">
  <section>
    <h2>What we collect</h2>
    <p>
      Pencilt is a local-first application. Your documents are stored on your device and never leave it unless you
      explicitly choose to export them.
    </p>
    <p>
      The web version at app.pencilt.com stores data in your browser's local storage. We do not have access to your
      documents.
    </p>
  </section>
  <section>
    <h2>Fonts and updates</h2>
    <p>
      Newsreader, Hanken Grotesk and JetBrains Mono come with Pencilt. If you choose another reading or writing font,
      Pencilt loads it from Google Fonts, which sees your IP address when it sends the font.
    </p>
    <p>
      The desktop app checks for new versions by asking our update server, which reads release details from GitHub. The
      check sends your app version and platform, never your notes.
    </p>
  </section>
  <section>
    <h2>Analytics</h2>
    <p>
      We may collect anonymous usage analytics (page views, feature usage) to improve the product. No personally
      identifiable information is collected. We do not use cookies for tracking.
    </p>
  </section>
  <section>
    <h2>Newsletter</h2>
    <p>
      If you sign up for product updates, we store your email address solely for the purpose of sending you updates
      about Pencilt. You can unsubscribe at any time.
    </p>
  </section>
  <section>
    <h2>Third parties</h2>
    <p>
      We do not sell, trade, or otherwise transfer your information to third parties. Desktop app downloads are served
      from GitHub Releases.
    </p>
  </section>
  <section>
    <h2>Contact</h2>
    <p>Questions about this policy? Contact us at <a href="mailto:hey@monoven.com">hey@monoven.com</a>.</p>
  </section>
</LegalPage>
