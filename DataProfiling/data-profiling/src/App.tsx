import { Box, Toolbar } from "@mui/material";
import { useState } from "react";
import HamburgerMenu from "./HamburgerMenu";
import DisplayReport from "./DisplayReport"
import FileUpload from "./FileUpload";
import ChatWithCsv from "./ChatWithCsv"
import SensitivityAnalysis from "./SensitivityAnalysis"
import DynamicAskQuestion from "./DynamicAskQuestion"

export default function App() {
  const [selectedMenu, setSelectedMenu] = useState("Upload");

  const renderContent = () => {
    console.log(selectedMenu);
    switch (selectedMenu) {
      case "Upload":
        return (
          <Box sx={{ flex: 2, display: "flex", flexDirection: "column", height: "100%", width: "100%" }}>
            <FileUpload />
          </Box>
        );

      case "DisplayReport":
        return (

          <Box sx={{ flex: 2, display: "flex", flexDirection: "column", height: "100%" }}>
            <DisplayReport />
          </Box>

        );

      case "ChatWithCsv":
        return (
          <>
            <Box sx={{ flex: 2, display: "flex", flexDirection: "column", height: "100%" }}>
              <ChatWithCsv />
            </Box>
          </>
        );

      case "SensitivityAnalysis":
        return (
          <>
            <Box sx={{ flex: 2, display: "flex", flexDirection: "column", height: "100%" }}>
              <SensitivityAnalysis />
            </Box>
          </>
        );

      case "DynamicAskQuestion":
        return (
          <>
            <Box sx={{ flex: 2, display: "flex", flexDirection: "column", height: "100%", width:"100%" }}>
              <DynamicAskQuestion />
            </Box>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      {/* Top AppBar */}
      <HamburgerMenu onMenuSelect={setSelectedMenu} />

      {/* Add Toolbar to push content below fixed AppBar */}
      <Toolbar />

      {/* Main layout */}
      <Box sx={{ display: "flex", flex: 1 }}>
        {/* Left Pane */}
        <Box
          sx={{
            flex: 1,
            borderRight: "1px solid #ddd",
            p: 2,
            bgcolor: "#fafafa",
          }}
        >
          <h3>Menu Selected:</h3>
          <p>{selectedMenu}</p>
        </Box>

        {/* Right Pane */}
        <Box sx={{ flex: 2, p: 3 }}>{renderContent()}</Box>
      </Box>
    </Box>
  );
}
