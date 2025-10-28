import React, { useState } from "react";
import {
    AppBar,
    Toolbar,
    IconButton,
    Typography,
    Drawer,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Box,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import AnalyticsIcon from "@mui/icons-material/Analytics";
import ChatIcon from "@mui/icons-material/Chat";
import PrivacyTipIcon from "@mui/icons-material/PrivacyTip";

interface HamburgerMenuProps {
    onMenuSelect: (menu: string) => void;
}

export default function HamburgerMenu({ onMenuSelect }: HamburgerMenuProps) {
    const [open, setOpen] = useState(false);

    const toggleDrawer = (state: boolean) => () => {
        setOpen(state);
    };

    const menuItems = [
        { text: "Upload", icon: <UploadFileIcon /> },
        { text: "DisplayReport", icon: <AnalyticsIcon /> },
        { text: "ChatWithCsv", icon: <ChatIcon /> },
        { text: "SensitivityAnalysis", icon: <PrivacyTipIcon /> },
        { text: "DynamicAskQuestion", icon: <ChatIcon /> },
    ];

    const handleSelect = (menu: string) => {
        onMenuSelect(menu);
        console.log(menu);
        setOpen(false);
    };

    return (
        <>
            {/* ✅ Top App Bar */}
            <AppBar
                position="fixed"
                sx={{
                    width: "100%",
                    backgroundColor: "#d71e28", // Wells Fargo red
                }}
            >
                <Toolbar>
                    <IconButton
                        edge="start"
                        color="inherit"
                        aria-label="menu"
                        onClick={toggleDrawer(true)}
                        sx={{ mr: 2 }}
                    >
                        <MenuIcon />
                    </IconButton>
                    <Typography
                        variant="h6"
                        sx={{
                            flexGrow: 1,
                            fontFamily: "Arial, sans-serif",
                            color: "white",
                            fontWeight: "bold",
                            fontSize: "40px",
                        }}
                    >
                        Data Profiling
                    </Typography>
                </Toolbar>
            </AppBar>

            {/* ✅ Left Drawer with ivory background */}
            <Drawer
                anchor="left"
                open={open}
                onClose={toggleDrawer(false)}
                PaperProps={{
                    sx: {
                        backgroundColor: "#FFFFF0", // Ivory
                        width: 250,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between", // Push footer to bottom
                        height: "100%",
                    },
                }}
            >
                {/* ✅ Menu Section */}
                <Box sx={{ flexGrow: 1 }}>
                    <List>
                        {menuItems.map((item) => (
                            <ListItem key={item.text} disablePadding>
                                <ListItemButton
                                    onClick={() => handleSelect(item.text)}
                                    sx={{
                                        "&:hover": {
                                            backgroundColor: "#FFFACD", // lighter yellow hover
                                        },
                                    }}
                                >
                                    <ListItemIcon>{item.icon}</ListItemIcon>
                                    <ListItemText primary={item.text} />
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>
                </Box>

                {/* ✅ Footer Section */}
                <Box
                    sx={{
                        textAlign: "center",
                        py: 1.5,
                        backgroundColor: "#d71e28",
                        color: "white",
                        fontSize: "0.85rem",
                        fontFamily: "Arial, sans-serif",
                        fontWeight: 500,
                    }}
                >
                    © {new Date().getFullYear()} Data Profiling. All rights reserved.
                </Box>
            </Drawer>
        </>
    );
}
