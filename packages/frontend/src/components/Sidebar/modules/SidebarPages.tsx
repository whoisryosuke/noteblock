import { useEffect, useState } from "react";
import Heading from "../../ui/Typography/Heading";
import type { Page } from "shared/types";
import { pagesService } from "../../../services/api/page";
import { Stack } from "../../../../styled-system/jsx";
import { BiPlus } from "react-icons/bi";
import { Link } from "@tanstack/react-router";

const SidebarPages = () => {
  const [pages, setPages] = useState<Page[]>([]);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const fetchPages = async () => {
      const result = await pagesService.findAll();
      console.log("pages", result);
      if (Array.isArray(result)) setPages(result);
    };
    fetchPages();
  }, [refresh]);

  const handleAddPage = async () => {
    await pagesService.create({
      title: "New page",
    });

    setRefresh(Date.now());
  };

  const renderItems = pages.map((page) => (
    <Link key={page.id} to="/page/$pageId" params={{ pageId: page.id }}>
      {page.title}
    </Link>
  ));

  return (
    <div>
      <Stack flexDir="row">
        <Heading as="h6">Pages</Heading>
        <button onClick={handleAddPage}>
          <BiPlus />
        </button>
      </Stack>
      <Stack>{renderItems}</Stack>
    </div>
  );
};

export default SidebarPages;
