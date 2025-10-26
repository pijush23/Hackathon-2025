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
import ReportIcon from '@mui/icons-material/Report';
import ChatIcon from '@mui/icons-material/Chat';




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
        { text: "DisplayReport", icon: <ReportIcon /> },
        { text: "ChatWithCsv", icon: <ChatIcon /> },
        { text: "SensitivityAnalysis", icon: <ChatIcon /> },
        { text: "DynamicAskQuestion", icon: <ChatIcon /> }
    ];

    const handleSelect = (menu: string) => {
        onMenuSelect(menu);
        console.log(menu);
        setOpen(false);
    };

    return (
        <>
            <AppBar position="fixed" color="primary" sx={{ width: "100%" }}>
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
                    <Typography variant="h6" sx={{
                        flexGrow: 1, 
                        fontFamily: 'Arial, sans-serif',
                        color: 'white',
                        fontWeight: "bold",
                        fontSize: '40px'
                    }}>
                        Data Profiling
                    </Typography>
                </Toolbar>
            </AppBar>

            <Drawer anchor="left" open={open} onClose={toggleDrawer(false)}>
                <Box sx={{ width: 250 }} role="presentation">
                    <List>
                        {menuItems.map((item) => (
                            <ListItem key={item.text} disablePadding>
                                <ListItemButton onClick={() => handleSelect(item.text)}>
                                    <ListItemIcon>{item.icon}</ListItemIcon>
                                    <ListItemText primary={item.text} />
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>
                </Box>
            </Drawer>
        </>
    );
}
