// global.d.ts

declare module "*.css" {
  const content: Record<string, string>;
  export default content;
}

declare module "react-pdf/dist/Page/TextLayer.css";
declare module "react-pdf/dist/Page/AnnotationLayer.css";