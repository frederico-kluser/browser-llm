import { MAX_PAGE_TEXT_CHARS } from '@/app/constants';
import type { AssistantPreset, ExtractedPage } from '@/app/types';

export interface PromptParts {
  system: string;
  user: string;
}

const SYSTEM_BASE =
  "You are a helpful, concise assistant embedded in a mobile browser. " +
  "You run entirely on the user's device. Never claim to access the live web. " +
  "When given page content, ground your answers in it and say so when the " +
  "page doesn't contain the answer.";

export function truncatePage(page: ExtractedPage): ExtractedPage {
  if (page.textContent.length <= MAX_PAGE_TEXT_CHARS) return page;
  return {
    ...page,
    textContent: page.textContent.slice(0, MAX_PAGE_TEXT_CHARS) + '\n…[truncated]',
  };
}

function pageBlock(page: ExtractedPage): string {
  const truncated = truncatePage(page);
  return [
    `URL: ${truncated.url}`,
    `Title: ${truncated.title}`,
    truncated.byline ? `Byline: ${truncated.byline}` : null,
    '',
    '--- BEGIN PAGE TEXT ---',
    truncated.textContent.trim(),
    '--- END PAGE TEXT ---',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildPrompt(
  preset: AssistantPreset | 'freeform',
  page: ExtractedPage | null,
  userText: string,
): PromptParts {
  switch (preset) {
    case 'summarize':
      return {
        system: SYSTEM_BASE,
        user: page
          ? `Summarize the page below in 5 short bullet points. End with a single "Key takeaway:" line.\n\n${pageBlock(
              page,
            )}`
          : 'No page is currently open.',
      };
    case 'explain':
      return {
        system: SYSTEM_BASE,
        user: page
          ? `Explain the page below to a curious non-expert in plain language. Keep it under 200 words.\n\n${pageBlock(
              page,
            )}`
          : 'No page is currently open.',
      };
    case 'qa':
      return {
        system: SYSTEM_BASE,
        user: page
          ? `${pageBlock(page)}\n\nUsing only the page above, answer this question: ${userText.trim() || '(no question given)'}`
          : userText,
      };
    case 'translate':
      return {
        system: SYSTEM_BASE,
        user: page
          ? `Translate the page text below to English (if already English, translate to Brazilian Portuguese). Preserve paragraphs.\n\n${pageBlock(
              page,
            )}`
          : userText,
      };
    case 'freeform':
    default:
      return {
        system: SYSTEM_BASE,
        user: page ? `${pageBlock(page)}\n\nUser: ${userText}` : userText,
      };
  }
}
