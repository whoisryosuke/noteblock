import type { APIRoute } from "astro";
import qs from "qs";

export const GET: APIRoute = async ({ request }) => {
  // Get the URL parameters (like filters) from the browser request
  const url = new URL(request.url);
  const filterType = url.searchParams.get("type");
  const filterCategory = url.searchParams.get("category");
  // const filterQuery = url.searchParams.get("query");
  const filterTag = url.searchParams.get("tag");
  const page = url.searchParams.get("page") ?? 1;
  const pageSize = 12;
  // const populate = url.searchParams.get("populate") ?? null;

  // Get ENV values
  const STRAPI_TOKEN = import.meta.env.API_TOKEN;
  const STRAPI_URL = import.meta.env.API_URL;

  // Create search params for sorting and filtering content
  const params = {
    pagination: {
      page,
      pageSize,
    },
    filters: {},
    sort: [] as string[],
    populate: {
      publication: {
        fields: ["name", "url", "id"],
      },
      categories: {
        fields: ["title", "slug"],
      },
    },
  };

  // Filter by type
  if (filterType) {
    params.filters = { ...params.filters, type: { $eq: filterType } };
  }
  // Filter posts by title using search "query"
  // if (filterQuery) {
  //   params.filters = { ...params.filters, title: { $containsi: filterQuery } };
  // }

  // Filter posts by tag
  if (filterTag) {
    params.filters = { ...params.filters, tags: { slug: { $eq: filterTag } } };
  }

  // Filter by type
  if (filterCategory) {
    params.filters = {
      ...params.filters,
      categories: { slug: { $eq: filterCategory } },
    };
  }

  // Sort posts by release date
  params.sort.push("release_date:desc");

  const queryParams = qs.stringify(params, { encodeValuesOnly: true });

  // Create the API URL using search params
  const apiUrl = `${STRAPI_URL}api/posts?${queryParams}`;
  //   console.log("api url", apiUrl);

  // Fetch data from API
  try {
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${STRAPI_TOKEN}`,
      },
    });
    const data = await response.json();

    // Return the data back to React/Astro
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("error", error);
    return new Response(JSON.stringify({ error: "Failed to fetch" }), {
      status: 500,
    });
  }
};
