import type { Page } from "shared/types";
import type {
  CreatePageDto,
  PageSummary,
  PageTreeNode,
  UpdatePageDto,
} from "shared/pages";
import { API_BASE_URL } from "../../constants/api";
import { handleResponse } from "./shared";

const API_ENDPOINT_URL = `${API_BASE_URL}pages`;

export const pagesService = {
  /**
   * GET /pages
   * Fetches a list of pages with optional query parameters (skip, take, etc.)
   * Legacy list; prefer `tree()` (P3.1 hooks own new code).
   */
  async findAll(query?: Record<string, any>): Promise<Page[]> {
    const url = new URL(API_ENDPOINT_URL);
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, value.toString());
        }
      });
    }

    const response = await fetch(url.toString());
    return handleResponse<Page[]>(response);
  },

  /**
   * GET /pages/tree — top-level visible pages with `hasChildren`.
   */
  async tree(): Promise<PageTreeNode[]> {
    const response = await fetch(`${API_ENDPOINT_URL}/tree`);
    return handleResponse<PageTreeNode[]>(response);
  },

  /**
   * GET /pages/:id/children — ordered visible children (block order).
   */
  async children(id: string): Promise<PageTreeNode[]> {
    const response = await fetch(`${API_ENDPOINT_URL}/${id}/children`);
    return handleResponse<PageTreeNode[]>(response);
  },

  /**
   * GET /pages/:id
   * Fetches page metadata + breadcrumb ancestors.
   * Returns 404 for unknown ids (archived pages are returned; the UI
   * decides the fallback).
   */
  async findOne(
    id: string,
  ): Promise<{ page: PageSummary; breadcrumb: PageSummary[] } | null> {
    try {
      const response = await fetch(`${API_ENDPOINT_URL}/${id}`);
      if (response.status === 404) return null;
      return handleResponse<{
        page: PageSummary;
        breadcrumb: PageSummary[];
      }>(response);
    } catch (error) {
      console.error(`Error fetching page ${id}:`, error);
      throw error;
    }
  },

  /**
   * POST /pages — creates a page; with `parentId` also inserts the
   * `child_page` block transactionally (server-side).
   */
  async create(data: CreatePageDto): Promise<PageSummary> {
    const response = await fetch(API_ENDPOINT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    return handleResponse<PageSummary>(response);
  },

  /**
   * PATCH /pages/:id — rename and/or icon.
   */
  async update(id: string, data: UpdatePageDto): Promise<PageSummary> {
    const response = await fetch(`${API_ENDPOINT_URL}/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    return handleResponse<PageSummary>(response);
  },

  /**
   * DELETE /pages/:id — archives the page and its descendants (soft).
   */
  async archive(id: string): Promise<PageSummary> {
    const response = await fetch(`${API_ENDPOINT_URL}/${id}`, {
      method: "DELETE",
    });
    return handleResponse<PageSummary>(response);
  },

  /**
   * POST /pages/:id/restore — unarchives the page and its descendants.
   */
  async restore(id: string): Promise<PageSummary> {
    const response = await fetch(`${API_ENDPOINT_URL}/${id}/restore`, {
      method: "POST",
    });
    return handleResponse<PageSummary>(response);
  },
};
