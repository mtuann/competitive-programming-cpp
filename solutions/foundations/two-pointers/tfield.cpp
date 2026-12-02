// Problem: TFIELD - VOI 2015 Day 1 - Ruộng bậc thang
// Judge: VN SPOJ
// Source URL: https://vn.spoj.com/problems/TFIELD/
// Topic: weighted sliding window after sorting nested polygons by area
// Idea: compute doubled polygon areas, sort by area, turn them into ring weights, then scan each color with two pointers

#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

using namespace std;

struct PolygonInfo {
    __int128 area2;
    int color;
};

// Up to 10^6 vertices (2*10^6 numbers): read them with a buffered reader, since cin is slow on
// some standard libraries (libc++) even with sync_with_stdio(false).
static char buf[1 << 16];
static size_t buf_len = 0, buf_pos = 0;

static int read_char() {
    if (buf_pos == buf_len) {
        buf_len = fread(buf, 1, sizeof(buf), stdin);
        buf_pos = 0;
        if (buf_len == 0) return -1;
    }
    return buf[buf_pos++];
}

static long long read_int() {
    int c = read_char();
    while (c != '-' && (c < '0' || c > '9')) c = read_char();
    bool negative = c == '-';
    if (negative) c = read_char();
    long long x = 0;
    while (c >= '0' && c <= '9') {
        x = x * 10 + (c - '0');
        c = read_char();
    }
    return negative ? -x : x;
}

static __int128 abs128(__int128 x) {
    return x >= 0 ? x : -x;
}

static void print_area2(__int128 value) {
    __int128 whole = value / 2;
    int half = (int)(value % 2);

    if (whole == 0) {
        cout << '0';
    } else {
        string digits;
        while (whole > 0) {
            digits.push_back(char('0' + whole % 10));
            whole /= 10;
        }
        reverse(digits.begin(), digits.end());
        cout << digits;
    }

    cout << '.' << (half ? '5' : '0') << '\n';
}

int main() {
    int m = (int)read_int();
    int k = (int)read_int();

    vector<PolygonInfo> polys(m);
    vector<int> colors_present;
    vector<int> seen(m + 1, 0);

    for (int i = 0; i < m; ++i) {
        int n = (int)read_int();
        int color = (int)read_int();
        polys[i].color = color;
        if (!seen[color]) {
            seen[color] = 1;
            colors_present.push_back(color);
        }

        vector<pair<long long, long long> > pt(n);
        for (int j = 0; j < n; ++j) {
            pt[j].first = read_int();
            pt[j].second = read_int();
        }

        __int128 area2 = 0;
        for (int j = 0; j < n; ++j) {
            int nxt = (j + 1) % n;
            area2 += (__int128)pt[j].first * pt[nxt].second
                   - (__int128)pt[j].second * pt[nxt].first;
        }
        polys[i].area2 = abs128(area2);
    }

    sort(polys.begin(), polys.end(),
         [](const PolygonInfo& a, const PolygonInfo& b) {
             if (a.area2 != b.area2) return a.area2 < b.area2;
             return a.color < b.color;
         });

    vector<__int128> weight(m);
    vector<int> color(m);
    __int128 prev_area2 = 0;

    for (int i = 0; i < m; ++i) {
        weight[i] = polys[i].area2 - prev_area2;
        prev_area2 = polys[i].area2;
        color[i] = polys[i].color;
    }

    __int128 best = 0;

    for (int target_color : colors_present) {
        int left = 0;
        int changed = 0;
        __int128 sum = 0;

        for (int right = 0; right < m; ++right) {
            sum += weight[right];
            if (color[right] != target_color) ++changed;

            while (changed > k) {
                if (color[left] != target_color) --changed;
                sum -= weight[left];
                ++left;
            }

            if (sum > best) best = sum;
        }
    }

    print_area2(best);
    return 0;
}
