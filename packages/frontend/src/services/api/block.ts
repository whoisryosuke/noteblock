import type { Block, BlockType, Prisma } from "shared/types";
import { API_BASE_URL } from "../../constants/api";
import { handleResponse } from "./shared";

const API_ENDPOINT_URL = `${API_BASE_URL}blocks`;

export const blocksService = {
  /**
   * POST /blocks/upsert
   * Creates or updates a block keyed by its id. Flat sync contract:
   * foreign keys as scalars (no nested `connect` objects).
   */
  async upsert(
    data: Prisma.BlockUncheckedCreateInput & { id: string },
  ): Promise<Block> {
    const response = await fetch(`${API_ENDPOINT_URL}/upsert`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return handleResponse<Block>(response);
  },

  /**
   * GET /blocks/page/:pageId
   * Fetches the blocks belonging to a page, ordered by `order`.
   */
  async findByPage(pageId: string): Promise<Block[]> {
    const response = await fetch(`${API_ENDPOINT_URL}/page/${pageId}`);
    return handleResponse<Block[]>(response);
  },

  /**
   * DELETE /blocks/:id
   * Deletes a block by its id.
   */
  async remove(id: string): Promise<Block> {
    const response = await fetch(`${API_ENDPOINT_URL}/${id}`, {
      method: "DELETE",
    });
    return handleResponse<Block>(response);
  },
};

export type { Block, BlockType };
