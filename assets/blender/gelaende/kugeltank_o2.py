"""Kugeltank für Sauerstoff, siehe kugeltank_() in gelaende.py"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from gelaende import *

kugeltank_("kugeltank_o2", TEAL, "O2")
