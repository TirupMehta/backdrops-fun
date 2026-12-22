export type Sponsor = {
  name: string;
  /** one short line about the product */
  blurb: string;
  url: string;
};

/**
 * Current sponsors. Add an entry to show it on the home page and beside every
 * background. Empty slots render as "Your product here" cards.
 */
export const SPONSORS: Sponsor[] = [];

/** How many slots the home page shows. */
export const SPONSOR_SLOTS = 3;

/** Dodo Payments' hosted checkout for a slot. The product, its price and its tax live in the Dodo dashboard. */
export const SPONSOR_CHECKOUT = "https://checkout.dodopayments.com/buy/pdt_0NudDT20ougvkSHow2pd9";

/** Buy Me a Coffee page, a tip jar for visitors, linked from the footer and the open source page. Not a way to buy a slot. */
export const COFFEE_LINK = "https://buymeacoffee.com/palakonweb";
