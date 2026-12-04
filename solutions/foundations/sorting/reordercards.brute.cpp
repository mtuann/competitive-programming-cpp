// Brute force for ABC213 C: simulate the deletions literally. Walk the rows from 1 upward; when row r has
// no card, delete the whole run of empty rows r..r'-1 (r' = the next row with a card) by moving every card
// below it up by r' - r. Same for the columns. O(N^2), no sorting and no lower_bound.
#include <iostream>
#include <vector>

using namespace std;

void squeeze(vector<long long> &v) {
    long long r = 1;
    while (true) {
        long long next = -1;  // the smallest coordinate >= r that holds a card
        for (long long x : v)
            if (x >= r && (next == -1 || x < next)) next = x;
        if (next == -1) return;
        if (next > r)
            for (long long &x : v)
                if (x >= next) x -= next - r;  // delete rows r .. next - 1
        r += 1;
    }
}

int main() {
    long long h, w;
    int n;
    cin >> h >> w >> n;
    vector<long long> a(n), b(n);
    for (int i = 0; i < n; ++i) cin >> a[i] >> b[i];
    squeeze(a);
    squeeze(b);
    for (int i = 0; i < n; ++i) cout << a[i] << ' ' << b[i] << '\n';
    return 0;
}
