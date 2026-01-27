import type { ReactNode } from "react";
import { BrowserRouter } from "react-router-dom";
import QueryProvider from "./QueryProvider";

interface AppProvidersProps {
  children: ReactNode;
}

const AppProviders = ({ children }: AppProvidersProps) => {
  return (
    <QueryProvider>
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </QueryProvider>
  );
};

// const AppProviders = ({ children }: AppProvidersProps) => {
//   return (
//     <QueryProvider>
//       {children}
//     </QueryProvider>
//   );
// };

export default AppProviders;
