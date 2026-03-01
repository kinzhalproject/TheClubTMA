// src/components/Sidebar.jsx
import React from 'react';
import { Drawer, List, ListItem, ListItemIcon, ListItemText, Divider } from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import CoffeeIcon from '@mui/icons-material/Coffee';
import PeopleIcon from '@mui/icons-material/People';

const Sidebar = ({ open, onClose }) => {
  return (
    <Drawer anchor="left" open={open} onClose={onClose}>
      <List sx={{ width: 250, pt: 2 }}>
        <ListItem button>
          <ListItemIcon><EventIcon /></ListItemIcon>
          <ListItemText primary="Мероприятия" />
        </ListItem>

        <ListItem button>
          <ListItemIcon><CoffeeIcon /></ListItemIcon>
          <ListItemText primary="Random Coffee" />
        </ListItem>

        <ListItem button>
          <ListItemIcon><PeopleIcon /></ListItemIcon>
          <ListItemText primary="Резиденты" />
        </ListItem>
      </List>
    </Drawer>
  );
};

export default Sidebar;