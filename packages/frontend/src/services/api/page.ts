import type { Page, Prisma } from "shared/types";
import type { PageSummary } from "shared/pages";
import { API_BASE_URL } from "../../constants/api";
import { handleResponse } from "./shared";
import { emitPageChange } from "./pageEvents";

const API_ENDPOINT_URL = `${API_BASE_URL}pages`;

export const pagesService = {
  /**
   * GET /pages
   * Fetches a list of pages with optional query parameters (skip, take, etc.)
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
   * POST /pages
   * Creates a new page using Prisma PageCreateInput
   */
  async create(data: Prisma.PageCreateInput): Promise<Page> {
    const response = await fetch(API_ENDPOINT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    const page = await handleResponse<Page>(response);
    emitPageChange(page.id, "created");
    return page;
  },

  /**
   * PATCH /pages/:id
   * Updates an existing page using Prisma PageUpdateInput
   */
  async update(id: string, data: Prisma.PageUpdateInput): Promise<Page> {
    const response = await fetch(`${API_ENDPOINT_URL}/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    const page = await handleResponse<Page>(response);
    emitPageChange(page.id, "updated");
    return page;
  },

  /**
   * DELETE /pages/:id
   * Deletes a page by its ID
   */
  async delete(id: string): Promise<Page> {
    const response = await fetch(`${API_ENDPOINT_URL}/${id}`, {
      method: "DELETE",
    });
    const page = await handleResponse<Page>(response);
    emitPageChange(page.id, "archived");
    return page;
  },
};
