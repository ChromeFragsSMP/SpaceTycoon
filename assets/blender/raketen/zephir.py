"""Triebwerk Zephir. Vorlage: 2 x 2 Zellen, kleine Oberstufenglocke"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from muster import *

triebwerk('zephir', 0.32, (0.4, 0.32, 0.67), [(0, 0, 0.55, 0.5, 1.8, 1.45, GLOCKE, 4)], rippen_seg=40)
