import PageHeader from "./PageHeader";
import PageContent from "./PageContent";

type Props = {
  id: string;
};

const PageScreen = ({ id }: Props) => {
  return (
    <div style={{ gridColumn: "span 6" }}>
      <PageHeader id={id} />

      <PageContent id={id} />
    </div>
  );
};

export default PageScreen;
