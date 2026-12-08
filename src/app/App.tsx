import { RouterProvider } from "react-router";
import { router } from "./routes";

export default function App() {
  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col">
      <RouterProvider router={router} fallbackElement={<div className="min-h-atlas-vvh bg-[#111111]" />} />
    </div>
  );
}
