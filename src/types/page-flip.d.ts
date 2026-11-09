// StPageFlip (paket `page-flip`) tidak menyertakan type definition.
declare module "page-flip" {
    export type FlipCorner = "top" | "bottom";

    export interface PageFlipSettings {
        width: number;
        height: number;
        size?: "fixed" | "stretch";
        minWidth?: number;
        maxWidth?: number;
        minHeight?: number;
        maxHeight?: number;
        drawShadow?: boolean;
        flippingTime?: number;
        usePortrait?: boolean;
        startZIndex?: number;
        autoSize?: boolean;
        maxShadowOpacity?: number;
        showCover?: boolean;
        mobileScrollSupport?: boolean;
        clickEventForward?: boolean;
        useMouseEvents?: boolean;
        swipeDistance?: number;
        showPageCorners?: boolean;
        disableFlipByClick?: boolean;
    }

    export class PageFlip {
        constructor(element: HTMLElement, settings: PageFlipSettings);
        loadFromHTML(items: NodeListOf<HTMLElement> | HTMLElement[]): void;
        updateFromHtml(items: NodeListOf<HTMLElement> | HTMLElement[]): void;
        flipNext(corner?: FlipCorner): void;
        flipPrev(corner?: FlipCorner): void;
        turnToPage(pageNum: number): void;
        turnToNextPage(): void;
        turnToPrevPage(): void;
        getCurrentPageIndex(): number;
        getPageCount(): number;
        destroy(): void;
        on(event: "flip", callback: (e: { data: number }) => void): void;
        on(
            event: "changeState",
            callback: (e: { data: "user_fold" | "fold_corner" | "flipping" | "read" }) => void,
        ): void;
        on(event: "init", callback: (e: { data: { page: number; mode: string } }) => void): void;
    }
}
