/** View models for section landing pages. Built from content-index.ts. */

export interface CardArticle {
	title: string;
	/** Base-prefixed. */
	href: string;
	description?: string;
	/** 'YYYY-MM-DD', for <time datetime>. */
	publishedAt?: string;
	/** Formatted at build time (Asia/Shanghai). */
	dateLabel?: string;
	/** Real section name, shown in the meta line when the list mixes sections. */
	sectionTitle?: string;
}

export interface CardSection {
	title: string;
	href: string;
	description?: string;
	/** Articles in this section and below. */
	count: number;
	hue: number;
}
