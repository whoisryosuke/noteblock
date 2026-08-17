import React, { useEffect } from "react";
import { pagesService } from "../../services/api/page";

type Props = {};

const APITest = (props: Props) => {
  const getData = async () => {
    const result = await pagesService.findAll();
    console.log("pages", result);
  };

  useEffect(() => {
    getData();
  }, []);

  return <div>APITest</div>;
};

export default APITest;
