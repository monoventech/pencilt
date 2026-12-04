<script lang="ts">
  import LegalPage from '#lib/components/LegalPage.svelte'
  import { config } from '#lib/config.ts'
  import { linkTo } from '#lib/links.ts'
</script>

<svelte:head>
  <title>Terms of service · Pencilt</title>
  <link rel="canonical" href="https://pencilt.com/legal/terms/" />
</svelte:head>

<LegalPage title="Terms of service" updated="December 2026">
  <section>
    <h2>Acceptance</h2>
    <p>By using Pencilt, you agree to these terms. If you do not agree, do not use the software.</p>
  </section>
  <section>
    <h2>License</h2>
    <p>
      Pencilt is open source under the MIT License. You can use, change and share it, as long as you keep the license
      and copyright notice with it. The full license is
      <a {...linkTo(`${config.githubUrl}/blob/main/LICENSE`)}>on GitHub</a>.
    </p>
  </section>
  <section>
    <h2>Your content</h2>
    <p>
      You retain full ownership of any content you create using Pencilt. Your documents are stored locally on your
      device. We do not access, read, or store your content.
    </p>
  </section>
  <section>
    <h2>Disclaimer</h2>
    <p>
      Pencilt is provided "as is" without warranty of any kind. We are not liable for any damages arising from the use
      of this software. Please keep backups of important documents.
    </p>
  </section>
  <section>
    <h2>Changes</h2>
    <p>
      We may update these terms from time to time. Continued use of Pencilt after changes constitutes acceptance of the
      updated terms.
    </p>
  </section>
  <section>
    <h2>Contact</h2>
    <p>Questions about these terms? Contact us at <a href="mailto:hey@monoven.com">hey@monoven.com</a>.</p>
  </section>
</LegalPage>
