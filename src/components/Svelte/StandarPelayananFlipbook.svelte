<script lang="ts">
    import { onMount } from "svelte";
    import Icon from "@iconify/svelte";
    import type { PageFlip as PageFlipType } from "page-flip";

    const PDF_URL = "/standart-pelayanan.pdf";

    type Status = "idle" | "loading" | "ready" | "error";

    let status = $state<Status>("idle");
    let progress = $state(0);
    let pageCount = $state(0);
    let currentPage = $state(1);
    let loadError = $state("");

    let rootEl: HTMLDivElement | null = null;
    let bookEl: HTMLDivElement | null = null;
    let flip: PageFlipType | null = null;

    async function openFlipbook() {
        if (status === "loading" || status === "ready") return;
        if (!bookEl) return;

        status = "loading";
        progress = 0;
        loadError = "";
        bookEl.replaceChildren();

        try {
            const pdfjs = await import("pdfjs-dist");
            const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
            pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

            const doc = await pdfjs.getDocument({ url: PDF_URL }).promise;
            pageCount = doc.numPages;

            const targetWidth = 640;
            const firstPage = await doc.getPage(1);
            const firstViewport = firstPage.getViewport({ scale: 1 });
            const aspect = firstViewport.height / firstViewport.width;
            const scale = targetWidth / firstViewport.width;

            const pages: HTMLElement[] = [];
            for (let i = 1; i <= doc.numPages; i++) {
                const page = await doc.getPage(i);
                const viewport = page.getViewport({ scale });
                const canvas = document.createElement("canvas");
                canvas.width = Math.floor(viewport.width);
                canvas.height = Math.floor(viewport.height);
                await page.render({ canvas, viewport }).promise;

                const pageEl = document.createElement("div");
                pageEl.className = "flip-page";
                const img = document.createElement("img");
                img.src = canvas.toDataURL("image/jpeg", 0.82);
                img.alt = `Standar Pelayanan halaman ${i}`;
                img.decoding = "async";
                img.draggable = false;
                pageEl.appendChild(img);
                pages.push(pageEl);

                progress = Math.round((i / doc.numPages) * 100);
            }

            bookEl.append(...pages);
            status = "ready";

            // Tunggu DOM ter-update agar ukuran kontainer terukur sebelum init.
            await new Promise((r) => requestAnimationFrame(() => r(null)));

            const { PageFlip } = await import("page-flip");
            const pf = new PageFlip(bookEl, {
                width: targetWidth,
                height: Math.round(targetWidth * aspect),
                size: "stretch",
                minWidth: 280,
                maxWidth: targetWidth,
                minHeight: Math.round(280 * aspect),
                maxHeight: Math.round(targetWidth * aspect),
                showCover: true,
                usePortrait: true,
                drawShadow: true,
                maxShadowOpacity: 0.35,
                flippingTime: 800,
                mobileScrollSupport: false,
                autoSize: true,
            });
            pf.loadFromHTML(bookEl.querySelectorAll(".flip-page"));
            pf.on("flip", (e) => {
                currentPage = Number(e.data) + 1;
            });
            flip = pf;
            currentPage = 1;
        } catch (err) {
            console.error("[standar-pelayanan] gagal memuat flipbook:", err);
            loadError =
                "Dokumen gagal dimuat di perangkat ini. Silakan buka PDF secara langsung.";
            status = "error";
        }
    }

    function nextPage() {
        flip?.flipNext();
    }

    function prevPage() {
        flip?.flipPrev();
    }

    onMount(() => {
        // Muat otomatis begitu section masuk viewport (tanpa tombol).
        const obs = new IntersectionObserver(
            (entries) => {
                if (entries.some((e) => e.isIntersecting)) {
                    obs.disconnect();
                    openFlipbook();
                }
            },
            { rootMargin: "200px 0px", threshold: 0.05 },
        );
        if (rootEl) obs.observe(rootEl);

        return () => {
            obs.disconnect();
            flip?.destroy();
            flip = null;
        };
    });
</script>

<div bind:this={rootEl}>
    {#if status === "idle" || status === "loading"}
        <div class="border border-ink/10 bg-white p-10 text-center">
            <div
                class="w-14 h-14 mx-auto bg-yellow/20 text-ink flex items-center justify-center mb-4 animate-pulse"
            >
                <Icon icon="mdi:book-clock" width="28" height="28" />
            </div>
            <p class="font-bold text-ink mb-1">Menyiapkan flipbook…</p>
            <p class="text-xs text-ink/50 mb-5">
                Merender halaman PDF{pageCount ? ` (${pageCount} halaman)` : ""}.
            </p>
            <div class="w-full max-w-sm mx-auto h-1.5 bg-ink/10 overflow-hidden">
                <div class="h-full bg-green transition-all duration-200" style={`width:${progress}%`}></div>
            </div>
            <p class="text-xs font-bold text-green mt-2">{progress}%</p>
        </div>
    {:else if status === "error"}
        <div class="border border-ink/10 bg-white p-8 sm:p-10 text-center">
            <div
                class="w-14 h-14 mx-auto bg-red-50 text-red-600 flex items-center justify-center mb-4"
            >
                <Icon icon="mdi:alert-circle-outline" width="28" height="28" />
            </div>
            <p class="font-bold text-ink mb-1">Flipbook tidak dapat dimuat</p>
            <p class="text-sm text-ink/60 max-w-md mx-auto mb-6" role="alert">{loadError}</p>
            <div class="flex flex-wrap justify-center gap-3">
                <button
                    type="button"
                    onclick={openFlipbook}
                    class="inline-flex items-center gap-2 bg-green text-cream px-6 py-3 text-sm font-bold uppercase tracking-wider hover:bg-ink transition-colors"
                >
                    <Icon icon="mdi:reload" width="18" height="18" />
                    Coba Lagi
                </button>
                <a
                    href={PDF_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center gap-2 border border-ink/15 text-ink/60 px-6 py-3 text-sm font-bold uppercase tracking-wider hover:border-green hover:text-green transition-colors"
                >
                    <Icon icon="mdi:file-pdf-box" width="18" height="18" />
                    Buka PDF
                </a>
            </div>
        </div>
    {/if}

    {#if status === "ready"}
        <div class="flex flex-wrap items-center justify-center gap-2 mb-4">
            <button
                type="button"
                onclick={prevPage}
                disabled={currentPage <= 1}
                class="inline-flex items-center gap-1.5 border border-ink/15 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-ink/60 hover:border-green hover:text-green disabled:opacity-35 disabled:pointer-events-none transition-colors"
            >
                <Icon icon="mdi:chevron-left" width="16" height="16" />
                Sebelumnya
            </button>
            <span class="px-4 py-2.5 text-xs font-bold text-ink/60 whitespace-nowrap">
                Halaman {currentPage} / {pageCount}
            </span>
            <button
                type="button"
                onclick={nextPage}
                disabled={currentPage >= pageCount}
                class="inline-flex items-center gap-1.5 border border-ink/15 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-ink/60 hover:border-green hover:text-green disabled:opacity-35 disabled:pointer-events-none transition-colors"
            >
                Berikutnya
                <Icon icon="mdi:chevron-right" width="16" height="16" />
            </button>
            <a
                href={PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-green hover:text-ink transition-colors"
            >
                <Icon icon="mdi:file-pdf-box" width="16" height="16" />
                PDF Asli
            </a>
        </div>
    {/if}

    <div bind:this={bookEl} class="flip-book mx-auto w-full max-w-5xl"></div>

    {#if status === "ready"}
        <p class="text-center text-[11px] text-ink/40 mt-3">
            Geser sudut halaman, klik sisi kanan/kiri, atau gunakan tombol navigasi.
        </p>
    {/if}
</div>

<style>
    :global(.flip-book) {
        touch-action: pan-y;
    }
    :global(.flip-page) {
        background-color: #ffffff;
        overflow: hidden;
    }
    :global(.flip-page img) {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        user-select: none;
        -webkit-user-drag: none;
    }
</style>
